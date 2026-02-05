import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import {
  DataExportOptions,
  TimeSeriesData,
  AnalyticsMetric,
  GeneratedReport,
  HistoryEntry
} from '../types';
import { dataTrackingService } from './dataTracking';

// Brand colors for Iverton AI
const BRAND_COLORS = {
  primary: [124, 58, 237] as [number, number, number],    // Purple
  secondary: [16, 185, 129] as [number, number, number],  // Green
  dark: [31, 41, 55] as [number, number, number],
  gray: [156, 163, 175] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

export class DataExportService {
  /**
   * Export data in the specified format
   */
  async exportData(
    options: DataExportOptions,
    data?: {
      timeSeries?: TimeSeriesData[];
      metrics?: AnalyticsMetric[];
      history?: HistoryEntry[];
    }
  ): Promise<void> {
    const exportData = data || await this.gatherExportData(options);
    const filename = options.filename || this.generateFilename(options.format);

    switch (options.format) {
      case 'csv':
        await this.exportCSV(exportData, filename);
        break;
      case 'json':
        await this.exportJSON(exportData, filename);
        break;
      case 'excel':
      case 'xlsx':
        await this.exportExcel(exportData, filename, options);
        break;
      case 'pdf':
        await this.exportPDF(exportData, filename, options);
        break;
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }
  }

  /**
   * Export data as Excel
   */
  private async exportExcel(data: any, filename: string, options: DataExportOptions): Promise<void> {
    const workbook = XLSX.utils.book_new();

    // Metrics sheet
    if (data.metrics && data.metrics.length > 0) {
      const metricsData = data.metrics.map((metric: AnalyticsMetric) => ({
        'Metric': metric.name,
        'Value': metric.value,
        'Previous Value': metric.previousValue || '',
        'Change (%)': metric.change || '',
        'Unit': metric.unit || '',
        'Timestamp': format(new Date(metric.timestamp), 'yyyy-MM-dd HH:mm:ss')
      }));
      const metricsSheet = XLSX.utils.json_to_sheet(metricsData);
      XLSX.utils.book_append_sheet(workbook, metricsSheet, 'Metrics');
    }

    // Time Series sheet
    if (data.timeSeries && data.timeSeries.length > 0) {
      data.timeSeries.forEach((series: TimeSeriesData, index: number) => {
        const seriesData = series.data.map(point => ({
          'Timestamp': format(new Date(point.timestamp), 'yyyy-MM-dd HH:mm:ss'),
          'Value': point.value,
          'Metadata': point.metadata ? JSON.stringify(point.metadata) : ''
        }));
        const sheetName = `${series.metric}`.substring(0, 30) || `Series_${index + 1}`;
        const seriesSheet = XLSX.utils.json_to_sheet(seriesData);
        XLSX.utils.book_append_sheet(workbook, seriesSheet, sheetName);
      });
    }

    // Export info sheet
    const infoData = [{
      'Report': 'Iverton AI Dashboard Analytics',
      'Generated': format(new Date(), 'yyyy-MM-dd HH:mm:ss'),
      'Date Range': options.dateRange ?
        `${format(new Date(options.dateRange.start), 'yyyy-MM-dd')} to ${format(new Date(options.dateRange.end), 'yyyy-MM-dd')}` :
        'All time'
    }];
    const infoSheet = XLSX.utils.json_to_sheet(infoData);
    XLSX.utils.book_append_sheet(workbook, infoSheet, 'Report Info');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, filename);
  }

  /**
   * Export data as CSV with Iverton AI branding
   */
  private async exportCSV(data: any, filename: string): Promise<void> {
    // Add Iverton AI branding header
    let csvContent = '';
    csvContent += '# ================================================\n';
    csvContent += '# IVERTON AI - Dashboard Analytics Export\n';
    csvContent += '# ================================================\n';
    csvContent += `# Generated: ${format(new Date(), 'PPP pp')}\n`;
    csvContent += '# ================================================\n';
    csvContent += '#\n';

    const csvData = this.prepareCSVData(data);
    const csv = Papa.unparse(csvData);
    csvContent += csv;

    // Add branding footer
    csvContent += '\n#\n';
    csvContent += '# ================================================\n';
    csvContent += '# Confidential - Iverton AI\n';
    csvContent += '# https://ivertonai.com\n';
    csvContent += '# ================================================\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, filename);
  }

  /**
   * Export data as JSON with Iverton AI metadata
   */
  private async exportJSON(data: any, filename: string): Promise<void> {
    const exportObj = {
      reportInfo: {
        generator: 'Iverton AI Dashboard Analytics',
        generatedAt: new Date().toISOString(),
        version: '1.0',
        confidential: true,
        website: 'https://ivertonai.com'
      },
      ...data
    };
    const jsonString = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    saveAs(blob, filename);
  }

  /**
   * Export data as PDF report with Iverton AI branding
   */
  private async exportPDF(
    data: any,
    filename: string,
    options: DataExportOptions
  ): Promise<void> {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 20;
    let yPosition = 15;

    // Helper function
    const addText = (text: string, x: number, y: number, size: number, color: [number, number, number], bold: boolean = false) => {
      pdf.setFontSize(size);
      pdf.setTextColor(color[0], color[1], color[2]);
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.text(text, x, y);
    };

    // Header background
    pdf.setFillColor(BRAND_COLORS.primary[0], BRAND_COLORS.primary[1], BRAND_COLORS.primary[2]);
    pdf.rect(0, 0, pageWidth, 40, 'F');

    // Header title
    addText('IVERTON AI', margin, 18, 18, BRAND_COLORS.white, true);
    addText('Dashboard Analytics Report', margin, 28, 12, BRAND_COLORS.white);

    // Report date in header
    addText(`Generated: ${format(new Date(), 'PPP')}`, pageWidth - margin - 55, 18, 9, BRAND_COLORS.white);

    yPosition = 50;

    // Date range
    if (options.dateRange) {
      addText(
        `Date Range: ${format(new Date(options.dateRange.start), 'MMM dd, yyyy')} - ${format(new Date(options.dateRange.end), 'MMM dd, yyyy')}`,
        margin,
        yPosition,
        10,
        BRAND_COLORS.gray
      );
      yPosition += 15;
    }

    // Key Metrics section
    if (data.metrics && data.metrics.length > 0) {
      addText('KEY METRICS', margin, yPosition, 14, BRAND_COLORS.primary, true);
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, yPosition + 3, pageWidth - margin, yPosition + 3);
      yPosition += 15;

      data.metrics.forEach((metric: AnalyticsMetric) => {
        addText(`${metric.name}: ${metric.value} ${metric.unit || ''}`, margin + 5, yPosition, 10, BRAND_COLORS.dark);
        if (metric.change !== undefined) {
          const changeColor: [number, number, number] = metric.change >= 0 ? [34, 197, 94] : [239, 68, 68];
          const changeText = `${metric.change > 0 ? '+' : ''}${metric.change.toFixed(1)}%`;
          addText(changeText, 130, yPosition, 10, changeColor, true);
        }
        yPosition += 8;

        if (yPosition > pageHeight - 40) {
          pdf.addPage();
          yPosition = 20;
        }
      });
    }

    // Add charts if requested
    if (options.includeCharts && data.timeSeries) {
      await this.addChartsToPDF(pdf, data.timeSeries, yPosition);
    }

    // Add data tables
    if (data.timeSeries && data.timeSeries.length > 0) {
      this.addDataTablesToPDF(pdf, data.timeSeries, yPosition);
    }

    // Footer on all pages
    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);

      // Footer line
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

      // Footer text
      addText('Iverton AI - Dashboard Analytics', margin, pageHeight - 8, 8, BRAND_COLORS.gray);
      addText('CONFIDENTIAL', (pageWidth - 25) / 2, pageHeight - 8, 8, BRAND_COLORS.gray);
      addText(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, pageHeight - 8, 8, BRAND_COLORS.gray);
    }

    // Save PDF
    pdf.save(filename);
  }

  /**
   * Generate report from template
   */
  async generateReport(
    templateId: string,
    data: any,
    outputFormat: 'pdf' | 'html' = 'pdf'
  ): Promise<GeneratedReport> {
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const filename = `report_${templateId}_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.${outputFormat}`;

    let filePath: string;
    let size: number;

    if (outputFormat === 'pdf') {
      filePath = await this.generatePDFReport(templateId, data, filename);
      size = await this.getFileSize(filePath);
    } else {
      filePath = await this.generateHTMLReport(templateId, data, filename);
      size = await this.getFileSize(filePath);
    }

    return {
      id: reportId,
      configId: templateId,
      name: filename,
      format: outputFormat,
      filePath,
      size,
      generatedAt: Date.now(),
      downloadCount: 0,
      metadata: {
        template: templateId,
        dataPoints: this.countDataPoints(data)
      }
    };
  }

  /**
   * Capture dashboard screenshot for reports
   */
  async captureScreenshot(elementId: string): Promise<string> {
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with ID ${elementId} not found`);
    }

    const canvas = await html2canvas(element, {
      backgroundColor: '#1a1a2e',
      scale: 2,
      useCORS: true,
      allowTaint: true
    });

    return canvas.toDataURL('image/png');
  }

  /**
   * Export widget configuration
   */
  exportWidgetConfig(widgetId: string, format: 'json' | 'csv' = 'json'): void {
    // This would export widget configuration and data
    const widgetData = this.getWidgetData(widgetId);
    const filename = `widget_${widgetId}_config.${format}`;

    if (format === 'json') {
      const jsonString = JSON.stringify(widgetData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
      saveAs(blob, filename);
    } else {
      const csvData = this.flattenObjectForCSV(widgetData);
      const csv = Papa.unparse([csvData]);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, filename);
    }
  }

  // Private helper methods

  private async gatherExportData(options: DataExportOptions): Promise<any> {
    const data: any = {
      metadata: {
        exportedAt: new Date().toISOString(),
        dateRange: {
          start: format(new Date(options.dateRange.start), 'yyyy-MM-dd HH:mm:ss'),
          end: format(new Date(options.dateRange.end), 'yyyy-MM-dd HH:mm:ss')
        },
        metrics: options.metrics || []
      }
    };

    // Get time series data
    if (options.metrics) {
      data.timeSeries = [];
      for (const metric of options.metrics) {
        const timeSeriesData = dataTrackingService.getTimeSeriesData(
          metric,
          options.dateRange,
          'day'
        );
        data.timeSeries.push(timeSeriesData);
      }
    }

    // Get analytics metrics
    data.metrics = dataTrackingService.getAnalyticsMetrics(options.dateRange);

    // Get session analytics
    data.sessionAnalytics = dataTrackingService.getCurrentSessionAnalytics();

    return data;
  }

  private prepareCSVData(data: any): any[] {
    const csvData: any[] = [];

    // Add metrics data
    if (data.metrics) {
      csvData.push(['Metric', 'Value', 'Previous Value', 'Change (%)', 'Unit', 'Timestamp']);
      data.metrics.forEach((metric: AnalyticsMetric) => {
        csvData.push([
          metric.name,
          metric.value,
          metric.previousValue || '',
          metric.change || '',
          metric.unit || '',
          format(new Date(metric.timestamp), 'yyyy-MM-dd HH:mm:ss')
        ]);
      });
      csvData.push([]); // Empty row separator
    }

    // Add time series data
    if (data.timeSeries) {
      data.timeSeries.forEach((series: TimeSeriesData) => {
        csvData.push([`Time Series: ${series.metric}`]);
        csvData.push(['Timestamp', 'Value', 'Metadata']);
        series.data.forEach(point => {
          csvData.push([
            format(new Date(point.timestamp), 'yyyy-MM-dd HH:mm:ss'),
            point.value,
            point.metadata ? JSON.stringify(point.metadata) : ''
          ]);
        });
        csvData.push([]); // Empty row separator
      });
    }

    return csvData;
  }

  private generateFilename(formatType: string): string {
    const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
    return `iverton-dashboard-export-${timestamp}.${formatType}`;
  }

  private async addChartsToPDF(pdf: jsPDF, timeSeries: TimeSeriesData[], startY: number): Promise<void> {
    // This would capture chart images and add them to the PDF
    // For now, we'll add a placeholder
    pdf.setFontSize(16);
    pdf.text('Charts', 20, startY + 20);
    pdf.setFontSize(10);
    pdf.text('Chart visualizations would appear here in the full implementation', 20, startY + 35);
  }

  private addDataTablesToPDF(pdf: jsPDF, timeSeries: TimeSeriesData[], startY: number): void {
    let yPos = startY + 60;
    
    timeSeries.forEach((series, index) => {
      if (yPos > 250) {
        pdf.addPage();
        yPos = 20;
      }

      pdf.setFontSize(14);
      pdf.text(`Data Table: ${series.metric}`, 20, yPos);
      yPos += 15;

      pdf.setFontSize(8);
      
      // Add table headers
      pdf.text('Timestamp', 20, yPos);
      pdf.text('Value', 80, yPos);
      pdf.text('Metadata', 120, yPos);
      yPos += 10;

      // Add data rows (limit to prevent PDF bloat)
      const limitedData = series.data.slice(0, 20);
      limitedData.forEach(point => {
        pdf.text(format(new Date(point.timestamp), 'MM/dd HH:mm'), 20, yPos);
        pdf.text(point.value.toString(), 80, yPos);
        pdf.text(point.metadata ? JSON.stringify(point.metadata).substring(0, 30) + '...' : '', 120, yPos);
        yPos += 8;

        if (yPos > 270) {
          pdf.addPage();
          yPos = 20;
        }
      });

      yPos += 15;
    });
  }

  private async generatePDFReport(templateId: string, data: any, filename: string): Promise<string> {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 20;

    // Header background
    pdf.setFillColor(BRAND_COLORS.primary[0], BRAND_COLORS.primary[1], BRAND_COLORS.primary[2]);
    pdf.rect(0, 0, pageWidth, 40, 'F');

    // Header title
    pdf.setFontSize(18);
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.text('IVERTON AI', margin, 18);
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Report: ${templateId}`, margin, 28);

    // Generated date
    pdf.setFontSize(9);
    pdf.text(`Generated: ${format(new Date(), 'PPP')}`, pageWidth - margin - 55, 18);

    // Content
    pdf.setTextColor(BRAND_COLORS.dark[0], BRAND_COLORS.dark[1], BRAND_COLORS.dark[2]);
    pdf.setFontSize(12);
    pdf.text(`Data Points: ${this.countDataPoints(data)}`, margin, 60);

    // Footer
    pdf.setDrawColor(229, 231, 235);
    pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    pdf.setFontSize(8);
    pdf.setTextColor(BRAND_COLORS.gray[0], BRAND_COLORS.gray[1], BRAND_COLORS.gray[2]);
    pdf.text('Iverton AI - Automated Report', margin, pageHeight - 8);

    pdf.save(filename);

    // Return file path (in a real app, this would be the actual path)
    return `reports/${filename}`;
  }

  private async generateHTMLReport(templateId: string, data: any, filename: string): Promise<string> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Iverton AI - Dashboard Report</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #f9fafb; }
          .header { background: linear-gradient(135deg, #7C3AED, #5B21B6); color: white; padding: 30px 40px; }
          .header h1 { margin: 0 0 5px 0; font-size: 28px; }
          .header .subtitle { opacity: 0.9; font-size: 14px; }
          .content { padding: 30px 40px; }
          .metric { margin: 15px 0; padding: 20px; background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .metric h3 { margin: 0 0 10px 0; color: #7C3AED; }
          .footer { padding: 20px 40px; background: #f3f4f6; color: #6b7280; font-size: 12px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>IVERTON AI</h1>
          <div class="subtitle">Dashboard Report: ${templateId}</div>
          <div class="subtitle">Generated: ${format(new Date(), 'PPP')}</div>
        </div>
        <div class="content">
          <div class="metric">
            <h3>Summary</h3>
            <p>Data Points: ${this.countDataPoints(data)}</p>
          </div>
        </div>
        <div class="footer">
          <p>Iverton AI - Confidential Report</p>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    saveAs(blob, filename);

    return `reports/${filename}`;
  }

  private async getFileSize(filePath: string): Promise<number> {
    // In a real implementation, this would get actual file size
    return Math.floor(Math.random() * 1000000) + 50000; // Mock size
  }

  private countDataPoints(data: any): number {
    let count = 0;
    if (data.metrics) count += data.metrics.length;
    if (data.timeSeries) {
      data.timeSeries.forEach((series: TimeSeriesData) => {
        count += series.data.length;
      });
    }
    return count;
  }

  private getWidgetData(widgetId: string): any {
    // This would get actual widget data from stores
    return {
      id: widgetId,
      type: 'stats',
      data: { mockData: 'Widget configuration would be here' },
      exportedAt: new Date().toISOString()
    };
  }

  private flattenObjectForCSV(obj: any, prefix: string = ''): any {
    const flattened: any = {};
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const newKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          Object.assign(flattened, this.flattenObjectForCSV(obj[key], newKey));
        } else {
          flattened[newKey] = obj[key];
        }
      }
    }
    
    return flattened;
  }
}

// Singleton instance
export const dataExportService = new DataExportService();