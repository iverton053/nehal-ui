import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Download,
  Printer,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  Clock,
  CheckCircle,
  PieChart,
  BarChart3,
  Users,
  Building,
  Filter,
  X,
  Eye
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { format, parseISO, subDays, differenceInDays, startOfMonth, endOfMonth, eachMonthOfInterval } from 'date-fns';

type ReportType = 'profit_loss' | 'revenue' | 'aging' | 'expense';

interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

const FinancialReports: React.FC = () => {
  const {
    invoices,
    payments,
    expenses,
    clients,
    subscriptions,
    loading,
    fetchInvoices,
    fetchPayments,
    fetchExpenses,
    fetchClients,
    fetchSubscriptions,
  } = useFinancialStore();

  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  const [activeReport, setActiveReport] = useState<ReportType>('profit_loss');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | '1y' | 'custom'>('30d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    revenue: true,
    cogs: true,
    operating: true,
    other: false
  });

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([
        fetchInvoices(),
        fetchPayments(),
        fetchExpenses(),
        fetchClients(),
        fetchSubscriptions()
      ]);
    };
    loadData();
  }, [fetchInvoices, fetchPayments, fetchExpenses, fetchClients, fetchSubscriptions]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    try {
      return format(parseISO(dateString), 'dd MMM yyyy');
    } catch {
      return 'N/A';
    }
  };

  // Calculate date range
  const calculatedDateRange = useMemo((): DateRange => {
    const end = new Date();
    let start: Date;
    let label: string;

    switch (dateRange) {
      case '7d':
        start = subDays(end, 7);
        label = 'Last 7 Days';
        break;
      case '30d':
        start = subDays(end, 30);
        label = 'Last 30 Days';
        break;
      case '90d':
        start = subDays(end, 90);
        label = 'Last 90 Days';
        break;
      case '1y':
        start = subDays(end, 365);
        label = 'Last 12 Months';
        break;
      case 'custom':
        start = customStartDate ? new Date(customStartDate) : subDays(end, 30);
        label = 'Custom Range';
        break;
      default:
        start = subDays(end, 30);
        label = 'Last 30 Days';
    }

    return { start, end, label };
  }, [dateRange, customStartDate, customEndDate]);

  // Profit & Loss Data
  const profitLossData = useMemo(() => {
    const { start, end } = calculatedDateRange;

    // Revenue from paid invoices
    const paidInvoices = invoices.filter(inv => {
      if (inv.status !== 'paid') return false;
      const paidDate = inv.paid_at ? parseISO(inv.paid_at) : null;
      return paidDate && paidDate >= start && paidDate <= end;
    });

    const revenue = paidInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

    // Revenue breakdown by service category
    const revenueByCategory: Record<string, number> = {};
    paidInvoices.forEach(inv => {
      (inv.items || []).forEach(item => {
        const category = item.service?.category || 'Other Services';
        revenueByCategory[category] = (revenueByCategory[category] || 0) + (item.amount || 0);
      });
    });

    // If no breakdown, use total
    if (Object.keys(revenueByCategory).length === 0) {
      revenueByCategory['Service Revenue'] = revenue;
    }

    // Subscription revenue (MRR prorated for period)
    const periodDays = differenceInDays(end, start);
    const monthlyRevenue = subscriptions
      .filter(s => s.status === 'active')
      .reduce((sum, sub) => {
        const amount = sub.amount || 0;
        switch (sub.billing_cycle) {
          case 'yearly': return sum + (amount / 12);
          case 'quarterly': return sum + (amount / 3);
          default: return sum + amount;
        }
      }, 0);
    const subscriptionRevenue = (monthlyRevenue / 30) * periodDays;

    // Expenses by category
    const periodExpenses = expenses.filter(exp => {
      if (exp.status !== 'approved' || !exp.expense_date) return false;
      const expDate = parseISO(exp.expense_date);
      return expDate >= start && expDate <= end;
    });

    const expensesByCategory: Record<string, number> = {};
    periodExpenses.forEach(exp => {
      const category = exp.category || 'Other Expenses';
      expensesByCategory[category] = (expensesByCategory[category] || 0) + (exp.amount || 0);
    });

    const totalExpenses = periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    // Cost of Goods Sold (estimated as % of revenue for services)
    const cogs = revenue * 0.3; // 30% cost assumption for service delivery

    const grossProfit = revenue - cogs;
    const operatingExpenses = totalExpenses;
    const operatingIncome = grossProfit - operatingExpenses;
    const netIncome = operatingIncome;

    return {
      revenue: {
        total: revenue + subscriptionRevenue,
        breakdown: {
          ...revenueByCategory,
          'Subscription Revenue': subscriptionRevenue
        }
      },
      cogs: {
        total: cogs,
        breakdown: {
          'Service Delivery Costs': cogs * 0.6,
          'Platform & Tools': cogs * 0.25,
          'Third-party Services': cogs * 0.15
        }
      },
      grossProfit,
      operatingExpenses: {
        total: operatingExpenses,
        breakdown: expensesByCategory
      },
      operatingIncome,
      otherExpenses: {
        total: 0,
        breakdown: {
          'Interest': 0,
          'Depreciation': 0
        }
      },
      netIncome,
      margins: {
        gross: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
        operating: revenue > 0 ? (operatingIncome / revenue) * 100 : 0,
        net: revenue > 0 ? (netIncome / revenue) * 100 : 0
      }
    };
  }, [invoices, expenses, subscriptions, calculatedDateRange]);

  // Aging Report Data
  const agingData = useMemo(() => {
    const today = new Date();

    const unpaidInvoices = invoices.filter(
      inv => inv.status !== 'paid' && inv.status !== 'cancelled'
    );

    const buckets = {
      current: { invoices: [] as any[], total: 0 },
      '1-30': { invoices: [] as any[], total: 0 },
      '31-60': { invoices: [] as any[], total: 0 },
      '61-90': { invoices: [] as any[], total: 0 },
      '90+': { invoices: [] as any[], total: 0 }
    };

    unpaidInvoices.forEach(inv => {
      const dueDate = inv.due_date ? parseISO(inv.due_date) : null;
      const outstanding = (inv.total_amount || 0) - (inv.paid_amount || 0);

      if (!dueDate || outstanding <= 0) return;

      const daysOverdue = differenceInDays(today, dueDate);

      let bucket: keyof typeof buckets;
      if (daysOverdue <= 0) bucket = 'current';
      else if (daysOverdue <= 30) bucket = '1-30';
      else if (daysOverdue <= 60) bucket = '31-60';
      else if (daysOverdue <= 90) bucket = '61-90';
      else bucket = '90+';

      buckets[bucket].invoices.push({
        ...inv,
        daysOverdue: Math.max(0, daysOverdue),
        outstanding
      });
      buckets[bucket].total += outstanding;
    });

    const totalOutstanding = Object.values(buckets).reduce((sum, b) => sum + b.total, 0);

    // Group by client
    const clientAging: Record<string, { name: string; total: number; buckets: Record<string, number> }> = {};
    unpaidInvoices.forEach(inv => {
      const clientId = inv.client_id || inv.client?._id || 'unknown';
      const clientName = inv.client?.name || 'Unknown Client';
      const outstanding = (inv.total_amount || 0) - (inv.paid_amount || 0);
      const dueDate = inv.due_date ? parseISO(inv.due_date) : null;

      if (!dueDate || outstanding <= 0) return;

      const daysOverdue = differenceInDays(today, dueDate);
      let bucket: string;
      if (daysOverdue <= 0) bucket = 'current';
      else if (daysOverdue <= 30) bucket = '1-30';
      else if (daysOverdue <= 60) bucket = '31-60';
      else if (daysOverdue <= 90) bucket = '61-90';
      else bucket = '90+';

      if (!clientAging[clientId]) {
        clientAging[clientId] = { name: clientName, total: 0, buckets: {} };
      }
      clientAging[clientId].total += outstanding;
      clientAging[clientId].buckets[bucket] = (clientAging[clientId].buckets[bucket] || 0) + outstanding;
    });

    return {
      buckets,
      totalOutstanding,
      byClient: Object.values(clientAging).sort((a, b) => b.total - a.total)
    };
  }, [invoices]);

  // Revenue Report Data
  const revenueReportData = useMemo(() => {
    const { start, end } = calculatedDateRange;

    // Monthly breakdown
    const months = eachMonthOfInterval({ start, end });
    const monthlyRevenue = months.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);

      const monthPayments = payments.filter(p => {
        if (p.status !== 'completed' || !p.payment_date) return false;
        const date = parseISO(p.payment_date);
        return date >= monthStart && date <= monthEnd;
      });

      const monthInvoices = invoices.filter(inv => {
        if (inv.status !== 'paid' || !inv.paid_at) return false;
        const date = parseISO(inv.paid_at);
        return date >= monthStart && date <= monthEnd;
      });

      const paymentRevenue = monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const invoiceRevenue = monthInvoices.reduce((sum, i) => sum + (i.total_amount || 0), 0);

      return {
        month: format(monthStart, 'MMM yyyy'),
        revenue: paymentRevenue || invoiceRevenue,
        invoiceCount: monthInvoices.length
      };
    });

    // By client
    const clientRevenue: Record<string, { name: string; revenue: number; invoices: number }> = {};
    invoices
      .filter(inv => {
        if (inv.status !== 'paid' || !inv.paid_at) return false;
        const date = parseISO(inv.paid_at);
        return date >= start && date <= end;
      })
      .forEach(inv => {
        const clientId = inv.client_id || inv.client?._id || 'unknown';
        const clientName = inv.client?.name || 'Unknown';
        if (!clientRevenue[clientId]) {
          clientRevenue[clientId] = { name: clientName, revenue: 0, invoices: 0 };
        }
        clientRevenue[clientId].revenue += inv.total_amount || 0;
        clientRevenue[clientId].invoices += 1;
      });

    const totalRevenue = Object.values(clientRevenue).reduce((sum, c) => sum + c.revenue, 0);

    return {
      monthly: monthlyRevenue,
      byClient: Object.values(clientRevenue).sort((a, b) => b.revenue - a.revenue),
      total: totalRevenue,
      avgPerClient: Object.keys(clientRevenue).length > 0 ? totalRevenue / Object.keys(clientRevenue).length : 0
    };
  }, [invoices, payments, calculatedDateRange]);

  // Expense Report Data
  const expenseReportData = useMemo(() => {
    const { start, end } = calculatedDateRange;

    const periodExpenses = expenses.filter(exp => {
      if (!exp.expense_date) return false;
      const date = parseISO(exp.expense_date);
      return date >= start && date <= end;
    });

    const byCategory: Record<string, number> = {};
    const byVendor: Record<string, { name: string; total: number; count: number }> = {};
    const byStatus: Record<string, number> = { approved: 0, pending: 0, rejected: 0 };

    periodExpenses.forEach(exp => {
      const category = exp.category || 'Other';
      byCategory[category] = (byCategory[category] || 0) + (exp.amount || 0);

      const vendor = exp.vendor || 'Unknown';
      if (!byVendor[vendor]) byVendor[vendor] = { name: vendor, total: 0, count: 0 };
      byVendor[vendor].total += exp.amount || 0;
      byVendor[vendor].count += 1;

      byStatus[exp.status || 'pending'] += exp.amount || 0;
    });

    return {
      total: periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0),
      approved: periodExpenses.filter(e => e.status === 'approved').reduce((sum, e) => sum + (e.amount || 0), 0),
      byCategory: Object.entries(byCategory).sort((a, b) => b[1] - a[1]),
      byVendor: Object.values(byVendor).sort((a, b) => b.total - a.total),
      byStatus
    };
  }, [expenses, calculatedDateRange]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleExport = async (exportFormat: 'csv' | 'pdf' | 'json') => {
    setIsExporting(true);

    try {
      const timestamp = format(new Date(), 'yyyy-MM-dd');
      const filename = `iverton-financial-${activeReport}-report-${timestamp}`;

      if (exportFormat === 'pdf') {
        // PDF Export with Iverton AI branding
        const jsPDF = (await import('jspdf')).default;
        const pdf = new jsPDF();
        const pageWidth = pdf.internal.pageSize.width;
        const pageHeight = pdf.internal.pageSize.height;
        const margin = 20;
        let yPos = 15;

        // Brand colors
        const purple: [number, number, number] = [124, 58, 237];
        const darkGray: [number, number, number] = [31, 41, 55];
        const lightGray: [number, number, number] = [156, 163, 175];

        // Header background
        pdf.setFillColor(purple[0], purple[1], purple[2]);
        pdf.rect(0, 0, pageWidth, 40, 'F');

        // Header title
        pdf.setFontSize(18);
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.text('IVERTON AI', margin, 18);
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'normal');
        pdf.text('Financial Report', margin, 28);

        // Report date
        pdf.setFontSize(9);
        pdf.text(`Generated: ${format(new Date(), 'PPP')}`, pageWidth - margin - 55, 18);

        yPos = 50;

        // Report title
        pdf.setFontSize(16);
        pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
        pdf.setFont('helvetica', 'bold');
        const reportTitle = activeReport === 'profit_loss' ? 'Profit & Loss Statement' :
                           activeReport === 'revenue' ? 'Revenue Report' :
                           activeReport === 'aging' ? 'Accounts Receivable Aging' : 'Expense Report';
        pdf.text(reportTitle, margin, yPos);
        yPos += 8;

        pdf.setFontSize(10);
        pdf.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Period: ${calculatedDateRange.label}`, margin, yPos);
        yPos += 15;

        if (activeReport === 'profit_loss') {
          // Revenue Section
          pdf.setFontSize(12);
          pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          pdf.setFont('helvetica', 'bold');
          pdf.text('REVENUE', margin, yPos);
          yPos += 8;

          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'normal');
          Object.entries(profitLossData.revenue.breakdown).forEach(([key, value]) => {
            pdf.text(`${key}:`, margin + 5, yPos);
            pdf.text(formatCurrency(value), pageWidth - margin - 40, yPos, { align: 'right' });
            yPos += 6;
          });
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(34, 197, 94);
          pdf.text('Total Revenue:', margin + 5, yPos);
          pdf.text(formatCurrency(profitLossData.revenue.total), pageWidth - margin - 40, yPos, { align: 'right' });
          yPos += 15;

          // COGS Section
          pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          pdf.text('COST OF GOODS SOLD', margin, yPos);
          yPos += 8;
          pdf.setFont('helvetica', 'normal');
          Object.entries(profitLossData.cogs.breakdown).forEach(([key, value]) => {
            pdf.text(`${key}:`, margin + 5, yPos);
            pdf.text(`(${formatCurrency(value)})`, pageWidth - margin - 40, yPos, { align: 'right' });
            yPos += 6;
          });
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(239, 68, 68);
          pdf.text('Total COGS:', margin + 5, yPos);
          pdf.text(`(${formatCurrency(profitLossData.cogs.total)})`, pageWidth - margin - 40, yPos, { align: 'right' });
          yPos += 15;

          // Gross Profit
          pdf.setTextColor(234, 179, 8);
          pdf.text('GROSS PROFIT:', margin, yPos);
          pdf.text(formatCurrency(profitLossData.grossProfit), pageWidth - margin - 40, yPos, { align: 'right' });
          yPos += 15;

          // Operating Expenses
          pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          pdf.text('OPERATING EXPENSES', margin, yPos);
          yPos += 8;
          pdf.setFont('helvetica', 'normal');
          Object.entries(profitLossData.operatingExpenses.breakdown).forEach(([key, value]) => {
            pdf.text(`${key}:`, margin + 5, yPos);
            pdf.text(`(${formatCurrency(value)})`, pageWidth - margin - 40, yPos, { align: 'right' });
            yPos += 6;
          });
          yPos += 10;

          // Net Income
          pdf.setFontSize(14);
          pdf.setFont('helvetica', 'bold');
          const netColor = profitLossData.netIncome >= 0 ? [34, 197, 94] : [239, 68, 68];
          pdf.setTextColor(netColor[0], netColor[1], netColor[2]);
          pdf.text('NET INCOME:', margin, yPos);
          pdf.text(formatCurrency(profitLossData.netIncome), pageWidth - margin - 40, yPos, { align: 'right' });

        } else if (activeReport === 'aging') {
          // Aging Report
          pdf.setFontSize(12);
          pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          pdf.setFont('helvetica', 'bold');
          pdf.text(`Total Outstanding: ${formatCurrency(agingData.totalOutstanding)}`, margin, yPos);
          yPos += 15;

          // Table headers
          const colWidths = [50, 25, 25, 25, 25, 25, 30];
          const headers = ['Client', 'Current', '1-30', '31-60', '61-90', '90+', 'Total'];
          pdf.setFillColor(purple[0], purple[1], purple[2]);
          pdf.rect(margin, yPos - 5, pageWidth - margin * 2, 8, 'F');
          pdf.setTextColor(255, 255, 255);
          pdf.setFontSize(8);
          let xPos = margin + 2;
          headers.forEach((header, i) => {
            pdf.text(header, xPos, yPos);
            xPos += colWidths[i];
          });
          yPos += 8;

          // Table rows
          pdf.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
          pdf.setFont('helvetica', 'normal');
          agingData.byClient.forEach((client, idx) => {
            if (yPos > pageHeight - 30) {
              pdf.addPage();
              yPos = 20;
            }
            if (idx % 2 === 0) {
              pdf.setFillColor(249, 250, 251);
              pdf.rect(margin, yPos - 4, pageWidth - margin * 2, 6, 'F');
            }
            xPos = margin + 2;
            pdf.text(client.name.substring(0, 20), xPos, yPos);
            xPos += colWidths[0];
            pdf.text(formatCurrency(client.buckets['current'] || 0), xPos, yPos);
            xPos += colWidths[1];
            pdf.text(formatCurrency(client.buckets['1-30'] || 0), xPos, yPos);
            xPos += colWidths[2];
            pdf.text(formatCurrency(client.buckets['31-60'] || 0), xPos, yPos);
            xPos += colWidths[3];
            pdf.text(formatCurrency(client.buckets['61-90'] || 0), xPos, yPos);
            xPos += colWidths[4];
            pdf.text(formatCurrency(client.buckets['90+'] || 0), xPos, yPos);
            xPos += colWidths[5];
            pdf.setFont('helvetica', 'bold');
            pdf.text(formatCurrency(client.total), xPos, yPos);
            pdf.setFont('helvetica', 'normal');
            yPos += 6;
          });
        }

        // Footer on all pages
        const totalPages = pdf.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          pdf.setDrawColor(229, 231, 235);
          pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
          pdf.setFontSize(8);
          pdf.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
          pdf.text('Iverton AI - Financial Report', margin, pageHeight - 8);
          pdf.text('CONFIDENTIAL', (pageWidth - 25) / 2, pageHeight - 8);
          pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, pageHeight - 8);
        }

        pdf.save(`${filename}.pdf`);
      } else if (exportFormat === 'csv') {
        // CSV Export with Iverton AI branding header
        let csvContent = '';

        // Add Iverton AI branding header
        csvContent += '# Iverton AI Financial Report\n';
        csvContent += `# Generated: ${format(new Date(), 'PPP pp')}\n`;
        csvContent += `# Report Type: ${activeReport.replace('_', ' ').toUpperCase()}\n`;
        csvContent += `# Period: ${calculatedDateRange.label}\n`;
        csvContent += '#\n\n';

        if (activeReport === 'profit_loss') {
          csvContent += 'Profit & Loss Statement\n\n';
          csvContent += 'Category,Item,Amount\n';
          csvContent += 'REVENUE,,\n';
          Object.entries(profitLossData.revenue.breakdown).forEach(([key, value]) => {
            csvContent += `Revenue,"${key}",${value}\n`;
          });
          csvContent += `Revenue,Total Revenue,${profitLossData.revenue.total}\n\n`;
          csvContent += 'COST OF GOODS SOLD,,\n';
          Object.entries(profitLossData.cogs.breakdown).forEach(([key, value]) => {
            csvContent += `COGS,"${key}",${value}\n`;
          });
          csvContent += `COGS,Total COGS,${profitLossData.cogs.total}\n\n`;
          csvContent += `SUMMARY,Gross Profit,${profitLossData.grossProfit}\n\n`;
          csvContent += 'OPERATING EXPENSES,,\n';
          Object.entries(profitLossData.operatingExpenses.breakdown).forEach(([key, value]) => {
            csvContent += `Operating,"${key}",${value}\n`;
          });
          csvContent += `Operating,Total Operating Expenses,${profitLossData.operatingExpenses.total}\n\n`;
          csvContent += `SUMMARY,Net Income,${profitLossData.netIncome}\n`;
          csvContent += `MARGINS,Gross Margin,${profitLossData.margins.gross.toFixed(1)}%\n`;
          csvContent += `MARGINS,Operating Margin,${profitLossData.margins.operating.toFixed(1)}%\n`;
          csvContent += `MARGINS,Net Margin,${profitLossData.margins.net.toFixed(1)}%\n`;
        } else if (activeReport === 'aging') {
          csvContent += 'Accounts Receivable Aging Report\n\n';
          csvContent += `Total Outstanding,${agingData.totalOutstanding}\n\n`;
          csvContent += 'Client,Current,1-30 Days,31-60 Days,61-90 Days,90+ Days,Total\n';
          agingData.byClient.forEach(client => {
            csvContent += `"${client.name}",${client.buckets['current'] || 0},${client.buckets['1-30'] || 0},${client.buckets['31-60'] || 0},${client.buckets['61-90'] || 0},${client.buckets['90+'] || 0},${client.total}\n`;
          });
        } else if (activeReport === 'revenue') {
          csvContent += 'Revenue Report\n\n';
          csvContent += `Total Revenue,${revenueReportData.total}\n`;
          csvContent += `Total Clients,${revenueReportData.byClient.length}\n`;
          csvContent += `Average Per Client,${revenueReportData.avgPerClient}\n\n`;
          csvContent += 'Client,Revenue,Invoices,Percentage\n';
          revenueReportData.byClient.forEach(client => {
            const percentage = revenueReportData.total > 0 ? ((client.revenue / revenueReportData.total) * 100).toFixed(1) : '0';
            csvContent += `"${client.name}",${client.revenue},${client.invoices},${percentage}%\n`;
          });
        } else if (activeReport === 'expense') {
          csvContent += 'Expense Report\n\n';
          csvContent += `Total Expenses,${expenseReportData.total}\n`;
          csvContent += `Approved,${expenseReportData.approved}\n`;
          csvContent += `Pending,${expenseReportData.byStatus.pending}\n\n`;
          csvContent += 'Category,Amount\n';
          expenseReportData.byCategory.forEach(([category, amount]) => {
            csvContent += `"${category}",${amount}\n`;
          });
        }

        csvContent += '\n# End of Report\n';
        csvContent += '# Confidential - Iverton AI\n';

        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else if (exportFormat === 'json') {
        // JSON Export with metadata
        const reportTitle = activeReport === 'profit_loss' ? 'Profit & Loss Statement' :
                           activeReport === 'revenue' ? 'Revenue Report' :
                           activeReport === 'aging' ? 'Accounts Receivable Aging' : 'Expense Report';

        let reportData: any = {};
        if (activeReport === 'profit_loss') {
          reportData = profitLossData;
        } else if (activeReport === 'aging') {
          reportData = agingData;
        } else if (activeReport === 'revenue') {
          reportData = revenueReportData;
        } else if (activeReport === 'expense') {
          reportData = expenseReportData;
        }

        const exportObj = {
          reportInfo: {
            generator: 'Iverton AI Financial Reports',
            generatedAt: new Date().toISOString(),
            reportType: activeReport,
            reportTitle: reportTitle,
            period: calculatedDateRange.label,
            dateRange: {
              start: calculatedDateRange.start.toISOString(),
              end: calculatedDateRange.end.toISOString()
            }
          },
          data: reportData
        };

        const jsonString = JSON.stringify(exportObj, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
      }

      showSuccess('Export Complete', `Report exported as ${exportFormat.toUpperCase()}`);
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const reportTypes = [
    { id: 'profit_loss', label: 'Profit & Loss', icon: TrendingUp },
    { id: 'revenue', label: 'Revenue Report', icon: DollarSign },
    { id: 'aging', label: 'Aging Report', icon: Clock },
    { id: 'expense', label: 'Expense Report', icon: TrendingDown }
  ];

  const isLoading = loading.invoices || loading.payments || loading.expenses;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Financial Reports</h1>
          <p className="text-gray-400 mt-1">Generate and analyze financial statements</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <button
              disabled={isExporting}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center space-x-2 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <div className="absolute right-0 mt-1 w-36 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExport('pdf')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm flex items-center space-x-2"
              >
                <FileText className="w-4 h-4" />
                <span>PDF Report</span>
              </button>
              <button
                onClick={() => handleExport('csv')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>CSV</span>
              </button>
              <button
                onClick={() => handleExport('json')}
                disabled={isExporting}
                className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm flex items-center space-x-2"
              >
                <FileText className="w-4 h-4" />
                <span>JSON</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-2">
        <div className="flex space-x-2 overflow-x-auto">
          {reportTypes.map((report) => {
            const Icon = report.icon;
            return (
              <button
                key={report.id}
                onClick={() => setActiveReport(report.id as ReportType)}
                className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
                  activeReport === report.id
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{report.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <span className="text-gray-400">Period:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { value: '7d', label: '7 Days' },
              { value: '30d', label: '30 Days' },
              { value: '90d', label: '90 Days' },
              { value: '1y', label: '1 Year' }
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setDateRange(option.value as any)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  dateRange === option.value
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="text-sm text-gray-400">
            {format(calculatedDateRange.start, 'dd MMM yyyy')} - {format(calculatedDateRange.end, 'dd MMM yyyy')}
          </div>
        </div>
      </div>

      {/* Report Content */}
      {isLoading ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-8 text-center">
          <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading report data...</p>
        </div>
      ) : (
        <>
          {/* Profit & Loss Report */}
          {activeReport === 'profit_loss' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-green-500/20">
                  <p className="text-gray-400 text-sm">Total Revenue</p>
                  <p className="text-2xl font-bold text-green-400">{formatCurrency(profitLossData.revenue.total)}</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-yellow-500/20">
                  <p className="text-gray-400 text-sm">Gross Profit</p>
                  <p className="text-2xl font-bold text-yellow-400">{formatCurrency(profitLossData.grossProfit)}</p>
                  <p className="text-xs text-gray-500">{profitLossData.margins.gross.toFixed(1)}% margin</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-red-500/20">
                  <p className="text-gray-400 text-sm">Operating Expenses</p>
                  <p className="text-2xl font-bold text-red-400">{formatCurrency(profitLossData.operatingExpenses.total)}</p>
                </div>
                <div className={`bg-gray-800/50 rounded-xl p-5 border ${profitLossData.netIncome >= 0 ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
                  <p className="text-gray-400 text-sm">Net Income</p>
                  <p className={`text-2xl font-bold ${profitLossData.netIncome >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatCurrency(profitLossData.netIncome)}
                  </p>
                  <p className="text-xs text-gray-500">{profitLossData.margins.net.toFixed(1)}% margin</p>
                </div>
              </div>

              {/* Detailed Statement */}
              <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
                <div className="p-4 border-b border-dark-border">
                  <h3 className="text-lg font-semibold text-white">Income Statement</h3>
                  <p className="text-sm text-gray-400">{calculatedDateRange.label}</p>
                </div>

                {/* Revenue Section */}
                <div className="border-b border-dark-border">
                  <button
                    onClick={() => toggleSection('revenue')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      {expandedSections.revenue ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                      <span className="font-semibold text-white">REVENUE</span>
                    </div>
                    <span className="font-bold text-green-400">{formatCurrency(profitLossData.revenue.total)}</span>
                  </button>
                  {expandedSections.revenue && (
                    <div className="px-12 pb-4 space-y-2">
                      {Object.entries(profitLossData.revenue.breakdown).map(([key, value]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="text-gray-400">{key}</span>
                          <span className="text-gray-300">{formatCurrency(value)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* COGS Section */}
                <div className="border-b border-dark-border">
                  <button
                    onClick={() => toggleSection('cogs')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      {expandedSections.cogs ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                      <span className="font-semibold text-white">COST OF GOODS SOLD</span>
                    </div>
                    <span className="font-bold text-red-400">({formatCurrency(profitLossData.cogs.total)})</span>
                  </button>
                  {expandedSections.cogs && (
                    <div className="px-12 pb-4 space-y-2">
                      {Object.entries(profitLossData.cogs.breakdown).map(([key, value]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="text-gray-400">{key}</span>
                          <span className="text-gray-300">({formatCurrency(value)})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Gross Profit */}
                <div className="p-4 bg-gray-800/30 border-b border-dark-border">
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">GROSS PROFIT</span>
                    <span className="font-bold text-yellow-400">{formatCurrency(profitLossData.grossProfit)}</span>
                  </div>
                </div>

                {/* Operating Expenses Section */}
                <div className="border-b border-dark-border">
                  <button
                    onClick={() => toggleSection('operating')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      {expandedSections.operating ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                      <span className="font-semibold text-white">OPERATING EXPENSES</span>
                    </div>
                    <span className="font-bold text-red-400">({formatCurrency(profitLossData.operatingExpenses.total)})</span>
                  </button>
                  {expandedSections.operating && (
                    <div className="px-12 pb-4 space-y-2">
                      {Object.entries(profitLossData.operatingExpenses.breakdown).length > 0 ? (
                        Object.entries(profitLossData.operatingExpenses.breakdown).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-sm">
                            <span className="text-gray-400">{key}</span>
                            <span className="text-gray-300">({formatCurrency(value)})</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-500 text-sm">No operating expenses recorded</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Net Income */}
                <div className="p-4 bg-gray-800/50">
                  <div className="flex justify-between">
                    <span className="text-lg font-bold text-white">NET INCOME</span>
                    <span className={`text-lg font-bold ${profitLossData.netIncome >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {formatCurrency(profitLossData.netIncome)}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Revenue Report */}
          {activeReport === 'revenue' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-green-500/20">
                  <p className="text-gray-400 text-sm">Total Revenue</p>
                  <p className="text-2xl font-bold text-green-400">{formatCurrency(revenueReportData.total)}</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-blue-500/20">
                  <p className="text-gray-400 text-sm">Total Clients</p>
                  <p className="text-2xl font-bold text-blue-400">{revenueReportData.byClient.length}</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-purple-500/20">
                  <p className="text-gray-400 text-sm">Avg Revenue/Client</p>
                  <p className="text-2xl font-bold text-purple-400">{formatCurrency(revenueReportData.avgPerClient)}</p>
                </div>
              </div>

              {/* Monthly Trend */}
              <div className="bg-dark-card border border-dark-border rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Monthly Revenue Trend</h3>
                <div className="h-64">
                  {revenueReportData.monthly.length > 0 ? (
                    <div className="flex items-end justify-around h-full gap-2">
                      {revenueReportData.monthly.map((month, index) => {
                        const maxRevenue = Math.max(...revenueReportData.monthly.map(m => m.revenue), 1);
                        const height = (month.revenue / maxRevenue) * 100;
                        return (
                          <div key={month.month} className="flex-1 flex flex-col items-center">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${height}%` }}
                              transition={{ delay: index * 0.1 }}
                              className="w-full max-w-12 bg-gradient-to-t from-green-600 to-green-400 rounded-t relative group cursor-pointer"
                            >
                              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-800 px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                                {formatCurrency(month.revenue)}
                              </div>
                            </motion.div>
                            <span className="text-xs text-gray-400 mt-2">{month.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <p className="text-gray-400">No revenue data for this period</p>
                    </div>
                  )}
                </div>
              </div>

              {/* By Client */}
              <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
                <div className="p-4 border-b border-dark-border">
                  <h3 className="text-lg font-semibold text-white">Revenue by Client</h3>
                </div>
                {revenueReportData.byClient.length > 0 ? (
                  <table className="w-full">
                    <thead className="bg-dark-card">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">Client</th>
                        <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">Revenue</th>
                        <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">Invoices</th>
                        <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">% of Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border">
                      {revenueReportData.byClient.map((client, index) => {
                        const percentage = revenueReportData.total > 0
                          ? (client.revenue / revenueReportData.total) * 100
                          : 0;
                        return (
                          <tr key={index} className="hover:bg-gray-800/30">
                            <td className="px-6 py-4 text-white font-medium">{client.name}</td>
                            <td className="px-6 py-4 text-right text-green-400 font-medium">{formatCurrency(client.revenue)}</td>
                            <td className="px-6 py-4 text-right text-gray-400">{client.invoices}</td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-purple-500 rounded-full"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <span className="text-sm text-gray-400">{percentage.toFixed(1)}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-gray-400">No client revenue data</div>
                )}
              </div>
            </motion.div>
          )}

          {/* Aging Report */}
          {activeReport === 'aging' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Summary */}
              <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-orange-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Total Outstanding</p>
                    <p className="text-3xl font-bold text-orange-400">{formatCurrency(agingData.totalOutstanding)}</p>
                  </div>
                  <AlertCircle className="w-12 h-12 text-orange-400/50" />
                </div>
              </div>

              {/* Aging Buckets */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {[
                  { key: 'current', label: 'Current', color: 'green' },
                  { key: '1-30', label: '1-30 Days', color: 'yellow' },
                  { key: '31-60', label: '31-60 Days', color: 'orange' },
                  { key: '61-90', label: '61-90 Days', color: 'red' },
                  { key: '90+', label: '90+ Days', color: 'red' }
                ].map((bucket) => {
                  const data = agingData.buckets[bucket.key as keyof typeof agingData.buckets];
                  const percentage = agingData.totalOutstanding > 0
                    ? (data.total / agingData.totalOutstanding) * 100
                    : 0;
                  return (
                    <div
                      key={bucket.key}
                      className={`bg-gray-800/50 rounded-xl p-4 border border-${bucket.color}-500/30`}
                    >
                      <p className="text-gray-400 text-xs mb-1">{bucket.label}</p>
                      <p className={`text-xl font-bold text-${bucket.color}-400`}>{formatCurrency(data.total)}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">{data.invoices.length} invoices</span>
                        <span className="text-xs text-gray-500">{percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* By Client */}
              <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
                <div className="p-4 border-b border-dark-border">
                  <h3 className="text-lg font-semibold text-white">Aging by Client</h3>
                </div>
                {agingData.byClient.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-dark-card">
                        <tr>
                          <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">Client</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-green-400">Current</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-yellow-400">1-30</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-orange-400">31-60</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-red-400">61-90</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-red-400">90+</th>
                          <th className="px-6 py-3 text-right text-sm font-medium text-white">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dark-border">
                        {agingData.byClient.map((client, index) => (
                          <tr key={index} className="hover:bg-gray-800/30">
                            <td className="px-6 py-4 text-white font-medium">{client.name}</td>
                            <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(client.buckets['current'] || 0)}</td>
                            <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(client.buckets['1-30'] || 0)}</td>
                            <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(client.buckets['31-60'] || 0)}</td>
                            <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(client.buckets['61-90'] || 0)}</td>
                            <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(client.buckets['90+'] || 0)}</td>
                            <td className="px-6 py-4 text-right text-white font-bold">{formatCurrency(client.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-400">No outstanding invoices</div>
                )}
              </div>
            </motion.div>
          )}

          {/* Expense Report */}
          {activeReport === 'expense' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-red-500/20">
                  <p className="text-gray-400 text-sm">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-400">{formatCurrency(expenseReportData.total)}</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-green-500/20">
                  <p className="text-gray-400 text-sm">Approved</p>
                  <p className="text-2xl font-bold text-green-400">{formatCurrency(expenseReportData.approved)}</p>
                </div>
                <div className="bg-dark-card border border-dark-border rounded-xl p-5 border border-yellow-500/20">
                  <p className="text-gray-400 text-sm">Pending Approval</p>
                  <p className="text-2xl font-bold text-yellow-400">{formatCurrency(expenseReportData.byStatus.pending)}</p>
                </div>
              </div>

              {/* By Category */}
              <div className="bg-dark-card border border-dark-border rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Expenses by Category</h3>
                <div className="space-y-4">
                  {expenseReportData.byCategory.map(([category, amount], index) => {
                    const percentage = expenseReportData.total > 0 ? (amount / expenseReportData.total) * 100 : 0;
                    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6'];
                    const color = colors[index % colors.length];
                    return (
                      <div key={category}>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-300">{category}</span>
                          <span className="text-white font-medium">{formatCurrency(amount)}</span>
                        </div>
                        <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ delay: index * 0.1 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: color }}
                          />
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-gray-500">{percentage.toFixed(1)}%</span>
                        </div>
                      </div>
                    );
                  })}
                  {expenseReportData.byCategory.length === 0 && (
                    <p className="text-gray-400 text-center py-8">No expense data for this period</p>
                  )}
                </div>
              </div>

              {/* By Vendor */}
              <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
                <div className="p-4 border-b border-dark-border">
                  <h3 className="text-lg font-semibold text-white">Top Vendors</h3>
                </div>
                {expenseReportData.byVendor.length > 0 ? (
                  <table className="w-full">
                    <thead className="bg-dark-card">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">Vendor</th>
                        <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">Total</th>
                        <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">Transactions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border">
                      {expenseReportData.byVendor.slice(0, 10).map((vendor, index) => (
                        <tr key={index} className="hover:bg-gray-800/30">
                          <td className="px-6 py-4 text-white font-medium">{vendor.name}</td>
                          <td className="px-6 py-4 text-right text-red-400 font-medium">{formatCurrency(vendor.total)}</td>
                          <td className="px-6 py-4 text-right text-gray-400">{vendor.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-gray-400">No vendor data</div>
                )}
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
};

export default FinancialReports;
