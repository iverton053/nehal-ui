import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Calendar,
  TrendingUp,
  TrendingDown,
  Eye,
  Download,
  ChevronRight,
  Loader2,
  AlertCircle,
  BarChart3
} from 'lucide-react';
import { clientPortalService } from '../../services/clientPortalService';
import { format } from 'date-fns';

interface PortalReportsProps {
  portalId: string;
}

interface Report {
  _id: string;
  title: string;
  description?: string;
  type: string;
  status: string;
  dateRange: {
    start: string;
    end: string;
  };
  metrics: Array<{
    category: string;
    label: string;
    value: number;
    previousValue?: number;
    changePercent?: number;
  }>;
  sections: Array<{
    title: string;
    content: string;
    order: number;
  }>;
  viewCount: number;
  publishedAt?: string;
  createdAt: string;
}

const PortalReports: React.FC<PortalReportsProps> = ({ portalId }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, [portalId]);

  const loadReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await clientPortalService.getClientReports(portalId);
      if (result.success) {
        setReports(result.data || []);
      } else {
        setError(result.error || 'Failed to load reports');
      }
    } catch (err) {
      setError('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const loadReportDetails = async (reportId: string) => {
    try {
      const result = await clientPortalService.getClientReport(portalId, reportId);
      if (result.success) {
        setSelectedReport(result.data);
      }
    } catch (err) {
      console.error('Failed to load report details:', err);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'monthly': return 'bg-blue-100 text-blue-700';
      case 'weekly': return 'bg-green-100 text-green-700';
      case 'quarterly': return 'bg-purple-100 text-purple-700';
      case 'annual': return 'bg-orange-100 text-orange-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p>{error}</p>
      </div>
    );
  }

  if (selectedReport) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        <button
          onClick={() => setSelectedReport(null)}
          className="text-blue-600 hover:text-blue-800 flex items-center gap-2"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
          Back to Reports
        </button>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{selectedReport.title}</h2>
              {selectedReport.description && (
                <p className="text-gray-500 mt-1">{selectedReport.description}</p>
              )}
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(selectedReport.type)}`}>
                  {selectedReport.type}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(selectedReport.dateRange.start), 'MMM d')} - {format(new Date(selectedReport.dateRange.end), 'MMM d, yyyy')}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {selectedReport.viewCount} views
                </span>
              </div>
            </div>
          </div>

          {selectedReport.metrics && selectedReport.metrics.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Metrics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {selectedReport.metrics.map((metric, index) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-500">{metric.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{metric.value.toLocaleString()}</p>
                    {metric.changePercent !== undefined && (
                      <div className={`flex items-center gap-1 text-sm ${metric.changePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {metric.changePercent >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        {Math.abs(metric.changePercent).toFixed(1)}%
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedReport.sections && selectedReport.sections.length > 0 && (
            <div className="space-y-6">
              {selectedReport.sections.sort((a, b) => a.order - b.order).map((section, index) => (
                <div key={index}>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{section.title}</h3>
                  <div className="text-gray-600 whitespace-pre-wrap">{section.content}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <FileText className="w-12 h-12 mb-4" />
        <p className="text-lg font-medium">No reports available</p>
        <p className="text-sm">Reports will appear here once your agency publishes them.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-900">Reports</h2>
      <div className="grid gap-4">
        {reports.map((report) => (
          <motion.div
            key={report._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => loadReportDetails(report._id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <BarChart3 className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{report.title}</h3>
                  {report.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{report.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(report.type)}`}>
                      {report.type}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(report.dateRange.start), 'MMM d')} - {format(new Date(report.dateRange.end), 'MMM d, yyyy')}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default PortalReports;
