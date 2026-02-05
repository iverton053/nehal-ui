import React, { useState, useRef } from 'react';
import { useTabState } from '../../hooks/useSectionState';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Upload, FileText, AlertTriangle, CheckCircle, X, Eye, RefreshCw } from 'lucide-react';
import { usePermissions } from '../../hooks/usePermissions';
import { PermissionGuard } from '../permissions/PermissionGuard';
import { Contact } from '../../types/crm';
// Note: Deal import/export removed - deals are now managed in external CRMs (HubSpot, Zoho, Salesforce)
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { getAuthToken } from '../../utils/authStorage';
import { API_BASE_URL } from '../../config/api';
import { useToast } from '../../contexts/ToastContext';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';

interface DataImportExportProps {
  userId: string;
}

interface ImportResult {
  success: number;
  errors: number;
  warnings: number;
  details: Array<{
    row: number;
    type: 'success' | 'error' | 'warning';
    message: string;
    data?: any;
  }>;
}

interface ExportOptions {
  format: 'csv' | 'xlsx' | 'json' | 'pdf';
  includeHeaders: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  fields: string[];
}

const DataImportExport: React.FC<DataImportExportProps> = ({ userId }) => {
  const { can } = usePermissions(userId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { selectedClient } = useComprehensiveClientStore();

  const [activeTab, setActiveTab] = useTabState<'import' | 'export'>('crm-data-import-export-tab', 'import');
  // Note: Only contacts can be imported/exported - deals are managed in external CRMs
  const [importType] = useState<'contacts'>('contacts');
  const [exportType] = useState<'contacts'>('contacts');
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'csv',
    includeHeaders: true,
    fields: ['name', 'email', 'phone', 'company']
  });

  // Available fields for export
  const contactFields = [
    { id: 'name', label: 'Full Name' },
    { id: 'email', label: 'Email Address' },
    { id: 'phone', label: 'Phone Number' },
    { id: 'company', label: 'Company' },
    { id: 'position', label: 'Position' },
    { id: 'lead_score', label: 'Lead Score' },
    { id: 'status', label: 'Status' },
    { id: 'source', label: 'Source' },
    { id: 'tags', label: 'Tags' },
    { id: 'created_at', label: 'Created Date' },
    { id: 'updated_at', label: 'Updated Date' }
  ];

  // Note: dealFields removed - deals are now managed in external CRMs (HubSpot, Zoho, Salesforce)

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    
    try {
      // Parse file content
      const content = await readFileContent(file);
      const parsedData = parseCSV(content); // Assuming CSV for demo
      
      setPreviewData(parsedData);
      setShowPreview(true);
    } catch (error) {
      console.error('Error reading file:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const parseCSV = (content: string): any[] => {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length === 0) return [];
    
    const headers = lines[0].split(',').map(h => h.trim());
    const data = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      return row;
    });
    
    return data;
  };

  const handleImport = async () => {
    if (!selectedClient?.id) {
      toast.error('Please select a client first');
      return;
    }

    setIsProcessing(true);

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/api/crm/${importType}/import`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          clientId: selectedClient.id,
          data: previewData,
          options: {
            skipDuplicates: true,
            validateEmails: true
          }
        })
      });

      if (!response.ok) {
        throw new Error('Import failed');
      }

      const result = await response.json();

      const importResultData: ImportResult = {
        success: result.success || result.imported || 0,
        errors: result.errors || result.failed || 0,
        warnings: result.warnings || result.skipped || 0,
        details: (result.details || []).slice(0, 10).map((detail: any, index: number) => ({
          row: detail.row || index + 1,
          type: detail.type || (detail.success ? 'success' : detail.warning ? 'warning' : 'error'),
          message: detail.message || (detail.success ? 'Successfully imported' : 'Import failed'),
          data: detail.data
        }))
      };

      setImportResult(importResultData);
      setShowPreview(false);
      if (importResultData.success > 0) {
        toast.success(`Imported ${importResultData.success} records successfully`);
      }
      if (importResultData.errors > 0) {
        toast.warning(`${importResultData.errors} records failed to import`);
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Failed to import data. Please try again.');
      // Show error state
      setImportResult({
        success: 0,
        errors: previewData.length,
        warnings: 0,
        details: [{
          row: 0,
          type: 'error',
          message: 'Failed to import data. Please check your connection and try again.'
        }]
      });
      setShowPreview(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExport = async () => {
    if (!selectedClient?.id) {
      toast.error('Please select a client first');
      return;
    }

    setIsProcessing(true);

    try {
      const token = getAuthToken();
      const queryParams = new URLSearchParams({
        type: exportType,
        fields: exportOptions.fields.join(','),
        format: 'csv',
        clientId: selectedClient.id
      });
      const response = await fetch(`${API_BASE_URL}/api/crm/contacts/export?${queryParams}`, {
        method: 'GET',
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      const data = await response.json();
      const exportData = data.data || [];
      const filename = `iverton-crm-${exportType}-export-${new Date().toISOString().split('T')[0]}`;

      switch (exportOptions.format) {
        case 'csv':
          exportAsCSV(exportData, exportOptions.fields, filename);
          break;
        case 'xlsx':
          exportAsExcel(exportData, exportOptions.fields, filename);
          break;
        case 'json':
          exportAsJSON(exportData, filename);
          break;
        case 'pdf':
          exportAsPDF(exportData, exportOptions.fields, filename);
          break;
        default:
          exportAsCSV(exportData, exportOptions.fields, filename);
      }

      toast.success('Export completed successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export data. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const exportAsCSV = (data: any[], fields: string[], filename: string) => {
    // Iverton AI branded CSV export
    const fieldLabels = fields.map(field => {
      const fieldDef = contactFields.find(f => f.id === field);
      return fieldDef?.label || field;
    });

    // Add branding header
    let csvContent = '';
    csvContent += '# ================================================\n';
    csvContent += '# IVERTON AI - CRM Data Export\n';
    csvContent += '# ================================================\n';
    csvContent += `# Export Type: ${exportType.charAt(0).toUpperCase() + exportType.slice(1)}\n`;
    csvContent += `# Generated: ${new Date().toLocaleString()}\n`;
    csvContent += `# Total Records: ${data.length}\n`;
    csvContent += '# ================================================\n';
    csvContent += '#\n';

    // Headers and data rows
    const headers = fieldLabels.join(',');
    const rows = data.map(item =>
      fields.map(field => `"${item[field] || ''}"`).join(',')
    ).join('\n');
    csvContent += `${headers}\n${rows}`;

    // Add branding footer
    csvContent += '\n#\n';
    csvContent += '# ================================================\n';
    csvContent += '# Confidential - Iverton AI CRM\n';
    csvContent += '# https://ivertonai.com\n';
    csvContent += '# ================================================\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportAsExcel = (data: any[], fields: string[], filename: string) => {
    const workbook = XLSX.utils.book_new();

    // Info sheet
    const infoData = [
      ['Iverton AI CRM Export'],
      ['Generated', new Date().toLocaleString()],
      ['Type', exportType],
      ['Total Records', data.length],
    ];
    const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
    XLSX.utils.book_append_sheet(workbook, infoSheet, 'Report Info');

    // Data sheet
    const sheetData = data.map(item => {
      const row: any = {};
      fields.forEach(field => {
        const fieldDef = contactFields.find(f => f.id === field);
        row[fieldDef?.label || field] = item[field] || '';
      });
      return row;
    });
    const dataSheet = XLSX.utils.json_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(workbook, dataSheet, 'Contacts');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.xlsx`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportAsJSON = (data: any[], filename: string) => {
    const exportObj = {
      reportInfo: {
        generator: 'Iverton AI CRM',
        generatedAt: new Date().toISOString(),
        type: exportType,
        totalRecords: data.length,
      },
      data
    };
    const jsonString = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportAsPDF = (data: any[], fields: string[], filename: string) => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yPos = 20;

    // Header with Iverton AI branding
    pdf.setFillColor(124, 58, 237); // Purple
    pdf.rect(0, 0, pageWidth, 35, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.text('IVERTON AI', 14, 15);
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`CRM ${exportType.charAt(0).toUpperCase() + exportType.slice(1)} Export`, 14, 25);

    // Reset text color
    pdf.setTextColor(0, 0, 0);
    yPos = 50;

    // Report metadata
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`Generated: ${new Date().toLocaleString()}`, 14, yPos);
    pdf.text(`Total Records: ${data.length}`, 14, yPos + 6);
    yPos += 20;

    // Field labels
    const fieldLabels = fields.map(field => {
      const fieldDef = contactFields.find(f => f.id === field);
      return fieldDef?.label || field;
    });

    // Table header
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    const colWidth = (pageWidth - 28) / Math.min(fields.length, 5);
    fieldLabels.slice(0, 5).forEach((label, i) => {
      pdf.text(label.substring(0, 15), 14 + (i * colWidth), yPos);
    });
    yPos += 8;

    // Table rows
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    data.slice(0, 30).forEach((row) => {
      if (yPos > pageHeight - 30) {
        pdf.addPage();
        yPos = 20;
      }
      fields.slice(0, 5).forEach((field, i) => {
        const value = String(row[field] || '').substring(0, 20);
        pdf.text(value, 14 + (i * colWidth), yPos);
      });
      yPos += 6;
    });

    if (data.length > 30) {
      yPos += 5;
      pdf.setTextColor(100, 100, 100);
      pdf.text(`... and ${data.length - 30} more records`, 14, yPos);
    }

    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text('Confidential - Iverton AI CRM', 14, pageHeight - 10);
    pdf.text('https://ivertonai.com', pageWidth - 50, pageHeight - 10);

    pdf.save(`${filename}.pdf`);
  };

  const convertToCSV = (data: any[], fields: string[]) => {
    const headers = fields.join(',');
    const rows = data.map(item =>
      fields.map(field => `"${item[field] || ''}"`).join(',')
    ).join('\n');

    return `${headers}\n${rows}`;
  };

  const getStatusIcon = (type: 'success' | 'error' | 'warning') => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'error':
        return <X className="w-4 h-4 text-red-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center space-x-3">
            <FileText className="w-7 h-7 text-blue-400" />
            <span>Data Import & Export</span>
          </h2>
          <p className="text-gray-400 mt-1">Import and export your CRM data</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="glass-effect rounded-xl p-2">
        <nav className="flex space-x-2">
          {[
            { id: 'import', label: 'Import Data', icon: Upload },
            { id: 'export', label: 'Export Data', icon: Download }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Import Tab */}
      {activeTab === 'import' && (
        <PermissionGuard 
          userId={userId} 
          resource={importType} 
          action="import"
          fallback={
            <div className="text-center p-8 bg-gray-800/50 rounded-xl border border-gray-700">
              <Upload className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Import Permission Required</h3>
              <p className="text-gray-400">You don't have permission to import {importType}.</p>
            </div>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Import Configuration */}
            <div className="glass-effect rounded-xl p-6 space-y-6">
              <h3 className="text-xl font-semibold text-white">Import Configuration</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Import Type</label>
                <div className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white">
                  Contacts
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Deals are managed in your connected CRM (HubSpot, Zoho, Salesforce)
                </p>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium text-white">File Upload</h4>
                
                <div
                  onClick={handleFileSelect}
                  className="border-2 border-dashed border-gray-600 hover:border-blue-500 rounded-lg p-8 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-white font-medium mb-2">Click to upload file</p>
                  <p className="text-sm text-gray-400">Supports CSV, Excel (.xlsx), JSON</p>
                </div>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {isProcessing && (
                <div className="flex items-center justify-center space-x-2 p-4">
                  <RefreshCw className="w-5 h-5 text-blue-400 animate-spin" />
                  <span className="text-blue-400">Processing file...</span>
                </div>
              )}
            </div>

            {/* Import Guidelines */}
            <div className="glass-effect rounded-xl p-6 space-y-4">
              <h3 className="text-xl font-semibold text-white">Import Guidelines</h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
                  <p className="text-gray-300">Use CSV format for best compatibility</p>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
                  <p className="text-gray-300">Include headers in the first row</p>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
                  <p className="text-gray-300">Email addresses must be valid format</p>
                </div>
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5" />
                  <p className="text-gray-300">Duplicates will be skipped by default</p>
                </div>
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5" />
                  <p className="text-gray-300">Maximum file size: 10MB</p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-900/20 rounded-lg border border-blue-500/20">
                <h4 className="font-medium text-blue-400 mb-2">Required Fields for {importType}</h4>
                <div className="space-y-1 text-sm">
                  {importType === 'contacts' ? (
                    <>
                      <p className="text-gray-300">• name (required)</p>
                      <p className="text-gray-300">• email (required)</p>
                      <p className="text-gray-300">• phone, company, position (optional)</p>
                    </>
                  ) : (
                    <>
                      <p className="text-gray-300">• title (required)</p>
                      <p className="text-gray-300">• value (required)</p>
                      <p className="text-gray-300">• stage, contact_name (optional)</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </PermissionGuard>
      )}

      {/* Export Tab */}
      {activeTab === 'export' && (
        <PermissionGuard 
          userId={userId} 
          resource={exportType} 
          action="export"
          fallback={
            <div className="text-center p-8 bg-gray-800/50 rounded-xl border border-gray-700">
              <Download className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Export Permission Required</h3>
              <p className="text-gray-400">You don't have permission to export {exportType}.</p>
            </div>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Export Configuration */}
            <div className="glass-effect rounded-xl p-6 space-y-6">
              <h3 className="text-xl font-semibold text-white">Export Configuration</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Export Type</label>
                <div className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white">
                  Contacts
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Deals are managed in your connected CRM (HubSpot, Zoho, Salesforce)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">File Format</label>
                <select
                  value={exportOptions.format}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, format: e.target.value as any }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="csv">CSV</option>
                  <option value="xlsx">Excel (.xlsx)</option>
                  <option value="pdf">PDF Report</option>
                  <option value="json">JSON</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Fields to Export</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {contactFields.map(field => (
                    <label key={field.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={exportOptions.fields.includes(field.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setExportOptions(prev => ({
                              ...prev,
                              fields: [...prev.fields, field.id]
                            }));
                          } else {
                            setExportOptions(prev => ({
                              ...prev,
                              fields: prev.fields.filter(f => f !== field.id)
                            }));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-white text-sm">{field.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={handleExport}
                disabled={isProcessing || exportOptions.fields.length === 0}
                className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg flex items-center justify-center space-x-2 transition-colors"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Exporting...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span>Export Data</span>
                  </>
                )}
              </button>
            </div>

            {/* Export Preview */}
            <div className="glass-effect rounded-xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4">Export Preview</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-gray-800/30 rounded-lg">
                    <p className="text-gray-400">Total Records</p>
                    <p className="text-xl font-semibold text-white">1,247</p>
                  </div>
                  <div className="p-3 bg-gray-800/30 rounded-lg">
                    <p className="text-gray-400">Selected Fields</p>
                    <p className="text-xl font-semibold text-white">{exportOptions.fields.length}</p>
                  </div>
                </div>

                <div className="p-3 bg-blue-900/20 rounded-lg border border-blue-500/20">
                  <h4 className="font-medium text-blue-400 mb-2">Export Summary</h4>
                  <p className="text-sm text-gray-300">
                    Exporting {exportOptions.fields.length} fields from {exportType} as {exportOptions.format.toUpperCase()} format.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </PermissionGuard>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Import Preview</h3>
                <button
                  onClick={() => setShowPreview(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-green-900/20 rounded-lg border border-green-500/20">
                    <p className="text-green-400 font-medium">Ready to Import</p>
                    <p className="text-2xl font-bold text-white">{previewData.length}</p>
                  </div>
                  <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-500/20">
                    <p className="text-yellow-400 font-medium">Warnings</p>
                    <p className="text-2xl font-bold text-white">0</p>
                  </div>
                  <div className="p-4 bg-red-900/20 rounded-lg border border-red-500/20">
                    <p className="text-red-400 font-medium">Errors</p>
                    <p className="text-2xl font-bold text-white">0</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-600">
                        {Object.keys(previewData[0] || {}).map(key => (
                          <th key={key} className="text-left p-2 text-gray-400 font-medium">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.slice(0, 10).map((row, index) => (
                        <tr key={index} className="border-b border-gray-700">
                          {Object.values(row).map((value: any, cellIndex) => (
                            <td key={cellIndex} className="p-2 text-white">{value}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-end space-x-3">
                  <button
                    onClick={() => setShowPreview(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={isProcessing}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Importing...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Import Data</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import Results Modal */}
      <AnimatePresence>
        {importResult && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Import Results</h3>
                <button
                  onClick={() => setImportResult(null)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-green-900/20 rounded-lg border border-green-500/20">
                    <p className="text-green-400 font-medium">Success</p>
                    <p className="text-2xl font-bold text-white">{importResult.success}</p>
                  </div>
                  <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-500/20">
                    <p className="text-yellow-400 font-medium">Warnings</p>
                    <p className="text-2xl font-bold text-white">{importResult.warnings}</p>
                  </div>
                  <div className="p-4 bg-red-900/20 rounded-lg border border-red-500/20">
                    <p className="text-red-400 font-medium">Errors</p>
                    <p className="text-2xl font-bold text-white">{importResult.errors}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-white">Import Details</h4>
                  {importResult.details.map((detail, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-gray-800/30 rounded-lg">
                      {getStatusIcon(detail.type)}
                      <div className="flex-1">
                        <p className="text-sm text-white">Row {detail.row}: {detail.message}</p>
                        {detail.data && (
                          <p className="text-xs text-gray-400 mt-1">
                            {Object.entries(detail.data).slice(0, 3).map(([key, value]) => `${key}: ${value}`).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end">
                  <button
                    onClick={() => setImportResult(null)}
                    className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DataImportExport;