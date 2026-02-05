import { format } from 'date-fns';

// CSV Export utility with Iverton AI branding
export const exportToCSV = (data: any[], filename: string, headers?: string[]) => {
  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headerRow = headers || Object.keys(data[0]);

  // Add Iverton AI branding header
  let csvContent = '';
  csvContent += '# ================================================\n';
  csvContent += '# IVERTON AI - Financial Data Export\n';
  csvContent += '# ================================================\n';
  csvContent += `# Report: ${filename.charAt(0).toUpperCase() + filename.slice(1)}\n`;
  csvContent += `# Generated: ${format(new Date(), 'PPP pp')}\n`;
  csvContent += `# Total Records: ${data.length}\n`;
  csvContent += '# ================================================\n';
  csvContent += '#\n';

  csvContent += [
    headerRow.join(','),
    ...data.map(row =>
      headerRow.map(header => {
        const value = row[header];
        // Handle special characters and commas in values
        if (value === null || value === undefined) return '';
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    )
  ].join('\n');

  // Add branding footer
  csvContent += '\n#\n';
  csvContent += '# ================================================\n';
  csvContent += '# Confidential - Iverton AI Financial\n';
  csvContent += '# https://ivertonai.com\n';
  csvContent += '# ================================================\n';

  downloadFile(csvContent, `iverton-${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv');
};

// Excel-compatible CSV (with BOM for proper encoding) with Iverton AI branding
export const exportToExcel = (data: any[], filename: string, headers?: string[]) => {
  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headerRow = headers || Object.keys(data[0]);

  // Add Iverton AI info rows
  let excelContent = '';
  excelContent += 'IVERTON AI - Financial Data Export\n';
  excelContent += `Report: ${filename.charAt(0).toUpperCase() + filename.slice(1)}\n`;
  excelContent += `Generated: ${format(new Date(), 'PPP pp')}\n`;
  excelContent += `Total Records: ${data.length}\n`;
  excelContent += '\n';

  excelContent += [
    headerRow.join('\t'),
    ...data.map(row =>
      headerRow.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return '';
        return String(value);
      }).join('\t')
    )
  ].join('\n');

  excelContent += '\n\nConfidential - Iverton AI Financial\nhttps://ivertonai.com';

  // Add BOM for Excel to recognize UTF-8
  const BOM = '\uFEFF';
  downloadFile(BOM + excelContent, `iverton-${filename}-${format(new Date(), 'yyyy-MM-dd')}.xls`, 'application/vnd.ms-excel');
};

// JSON Export with Iverton AI metadata
export const exportToJSON = (data: any[], filename: string) => {
  const exportObj = {
    reportInfo: {
      generator: 'Iverton AI Financial',
      report: filename.charAt(0).toUpperCase() + filename.slice(1),
      generatedAt: new Date().toISOString(),
      totalRecords: data.length,
      confidential: true,
      website: 'https://ivertonai.com'
    },
    data
  };
  const jsonContent = JSON.stringify(exportObj, null, 2);
  downloadFile(jsonContent, `iverton-${filename}-${format(new Date(), 'yyyy-MM-dd')}.json`, 'application/json');
};

// PDF Export (basic HTML to PDF via print) with Iverton AI branding
export const exportToPDF = (title: string, content: string, filename: string) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    console.error('Could not open print window');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Iverton AI - ${title}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          padding: 0;
          margin: 0;
          color: #333;
        }
        .header {
          background: linear-gradient(135deg, #7C3AED, #5B21B6);
          color: white;
          padding: 30px 40px;
          margin-bottom: 30px;
        }
        .header h1 {
          margin: 0 0 5px 0;
          font-size: 28px;
          font-weight: bold;
        }
        .header .subtitle {
          opacity: 0.9;
          font-size: 14px;
        }
        .content {
          padding: 0 40px;
        }
        h2 { color: #7C3AED; margin-top: 30px; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 12px 8px;
          text-align: left;
        }
        th {
          background-color: #7C3AED;
          color: white;
          font-weight: 600;
        }
        tr:nth-child(even) { background-color: #fafafa; }
        .summary {
          background-color: #f5f3ff;
          padding: 20px;
          border-radius: 8px;
          margin: 20px 0;
          border-left: 4px solid #7C3AED;
        }
        .summary-item {
          display: inline-block;
          margin-right: 40px;
        }
        .summary-label { color: #666; font-size: 14px; }
        .summary-value { font-size: 24px; font-weight: bold; color: #7C3AED; }
        .positive { color: #10b981; }
        .negative { color: #ef4444; }
        .footer {
          margin-top: 40px;
          padding: 20px 40px;
          border-top: 2px solid #7C3AED;
          font-size: 12px;
          color: #666;
          display: flex;
          justify-content: space-between;
        }
        @media print {
          .header { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          th { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>IVERTON AI</h1>
        <div class="subtitle">${title}</div>
        <div class="subtitle">Generated on ${format(new Date(), 'MMMM dd, yyyy h:mm a')}</div>
      </div>
      <div class="content">
        ${content}
      </div>
      <div class="footer">
        <span>Confidential - Iverton AI Financial</span>
        <span>https://ivertonai.com</span>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.onload = () => {
    printWindow.print();
  };
};

// Generic file download helper
const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Format currency for export
export const formatCurrencyForExport = (amount: number, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount || 0);
};

// Invoice data transformer for export
export const transformInvoicesForExport = (invoices: any[]) => {
  return invoices.map(inv => ({
    'Invoice #': inv.invoice_number || '',
    'Client': inv.client?.name || 'Unknown',
    'Amount': inv.total_amount || 0,
    'Paid': inv.paid_amount || 0,
    'Outstanding': (inv.total_amount || 0) - (inv.paid_amount || 0),
    'Status': inv.status || '',
    'Issue Date': inv.issue_date ? format(new Date(inv.issue_date), 'yyyy-MM-dd') : '',
    'Due Date': inv.due_date ? format(new Date(inv.due_date), 'yyyy-MM-dd') : '',
  }));
};

// Client data transformer for export
export const transformClientsForExport = (clients: any[]) => {
  return clients.map(client => ({
    'Name': client.name || '',
    'Company': client.company || '',
    'Email': client.email || '',
    'Phone': client.phone || '',
    'Status': client.status || 'active',
    'Total Revenue': client.total_revenue || 0,
    'Outstanding': client.outstanding_balance || 0,
    'Created': client.created_at ? format(new Date(client.created_at), 'yyyy-MM-dd') : '',
  }));
};

// Subscription data transformer for export
export const transformSubscriptionsForExport = (subscriptions: any[]) => {
  return subscriptions.map(sub => ({
    'Client': sub.client?.name || 'Unknown',
    'Service': sub.service?.name || sub.name || 'Unknown',
    'Amount': sub.amount || 0,
    'Billing Cycle': sub.billing_cycle || 'monthly',
    'Status': sub.status || '',
    'Start Date': sub.start_date ? format(new Date(sub.start_date), 'yyyy-MM-dd') : '',
    'Next Billing': sub.next_billing_date ? format(new Date(sub.next_billing_date), 'yyyy-MM-dd') : '',
  }));
};

// Payment data transformer for export
export const transformPaymentsForExport = (payments: any[]) => {
  return payments.map(payment => ({
    'Date': payment.payment_date ? format(new Date(payment.payment_date), 'yyyy-MM-dd') : '',
    'Client': payment.client?.name || 'Unknown',
    'Invoice #': payment.invoice?.invoice_number || '',
    'Amount': payment.amount || 0,
    'Method': payment.payment_method || '',
    'Status': payment.status || '',
    'Reference': payment.reference || '',
  }));
};

// Expense data transformer for export
export const transformExpensesForExport = (expenses: any[]) => {
  return expenses.map(expense => ({
    'Date': expense.expense_date ? format(new Date(expense.expense_date), 'yyyy-MM-dd') : '',
    'Description': expense.description || '',
    'Category': expense.category || '',
    'Vendor': expense.vendor || '',
    'Amount': expense.amount || 0,
    'Status': expense.status || '',
    'Project': expense.project?.name || '',
  }));
};

// Budget data transformer for export
export const transformBudgetsForExport = (budgets: any[]) => {
  return budgets.map(budget => ({
    'Category': budget.category || '',
    'Budgeted': budget.budgeted_amount || 0,
    'Actual': budget.actual_amount || 0,
    'Variance': (budget.budgeted_amount || 0) - (budget.actual_amount || 0),
    'Variance %': budget.budgeted_amount
      ? (((budget.budgeted_amount - (budget.actual_amount || 0)) / budget.budgeted_amount) * 100).toFixed(1) + '%'
      : '0%',
    'Period': budget.period || '',
  }));
};

// Generate HTML table for PDF
export const generateHTMLTable = (data: any[], title?: string) => {
  if (!data || data.length === 0) return '<p>No data available</p>';

  const headers = Object.keys(data[0]);

  return `
    ${title ? `<h2>${title}</h2>` : ''}
    <table>
      <thead>
        <tr>
          ${headers.map(h => `<th>${h}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${data.map(row => `
          <tr>
            ${headers.map(h => {
              const value = row[h];
              const isNumber = typeof value === 'number';
              const isNegative = isNumber && value < 0;
              return `<td class="${isNegative ? 'negative' : ''}">${
                isNumber ? formatCurrencyForExport(value) : (value || '')
              }</td>`;
            }).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
};

// Generate summary section for PDF
export const generateSummaryHTML = (items: { label: string; value: string | number; isPositive?: boolean }[]) => {
  return `
    <div class="summary">
      ${items.map(item => `
        <div class="summary-item">
          <div class="summary-label">${item.label}</div>
          <div class="summary-value ${item.isPositive === true ? 'positive' : item.isPositive === false ? 'negative' : ''}">
            ${typeof item.value === 'number' ? formatCurrencyForExport(item.value) : item.value}
          </div>
        </div>
      `).join('')}
    </div>
  `;
};
