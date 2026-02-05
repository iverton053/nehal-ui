import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

// Simple table drawing helper (no autotable dependency)
const drawTable = (
  pdf: jsPDF,
  headers: string[],
  data: string[][],
  startY: number,
  margin: number,
  pageWidth: number
): number => {
  const colWidth = (pageWidth - margin * 2) / headers.length;
  const rowHeight = 8;
  let y = startY;

  // Header row
  pdf.setFillColor(124, 58, 237);
  pdf.rect(margin, y, pageWidth - margin * 2, rowHeight, 'F');
  pdf.setFontSize(8);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  headers.forEach((header, i) => {
    pdf.text(header, margin + i * colWidth + 3, y + 5.5);
  });
  y += rowHeight;

  // Data rows
  pdf.setTextColor(31, 41, 55);
  pdf.setFont('helvetica', 'normal');
  data.forEach((row, rowIndex) => {
    // Alternate row background
    if (rowIndex % 2 === 0) {
      pdf.setFillColor(249, 250, 251);
      pdf.rect(margin, y, pageWidth - margin * 2, rowHeight, 'F');
    }
    row.forEach((cell, i) => {
      const cellText = cell.length > 20 ? cell.substring(0, 18) + '..' : cell;
      pdf.text(cellText, margin + i * colWidth + 3, y + 5.5);
    });
    y += rowHeight;
  });

  return y;
};

// Campaign data interfaces
export interface CampaignExportData {
  id: string;
  name: string;
  platform: string;
  status: string;
  objective: string;
  budget: {
    type: 'daily' | 'lifetime';
    amount: number;
    spent: number;
    remaining: number;
  };
  schedule: {
    startDate: string;
    endDate?: string;
  };
  targeting: {
    locations: string[];
    ageRange: { min: number; max: number };
    gender: string;
    interests: string[];
  };
  metrics: {
    impressions: number;
    clicks: number;
    ctr: number;
    cpc: number;
    conversions: number;
    conversionRate: number;
    spend: number;
    roas: number;
  };
  creatives?: Array<{
    name: string;
    type: string;
    headline: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
}

export interface ExportOptions {
  format: 'pdf' | 'excel' | 'csv' | 'json';
  includeCreatives?: boolean;
  includeTargeting?: boolean;
  dateRange?: { start: string; end: string };
  clientBranding?: {
    companyName?: string;
    logo?: string;
    primaryColor?: string;
  };
}

class CampaignExportService {
  private primaryColor = '#7C3AED'; // Purple
  private secondaryColor = '#1F2937';

  // Main export method
  async exportCampaign(campaign: CampaignExportData, options: ExportOptions): Promise<void> {
    switch (options.format) {
      case 'pdf':
        await this.exportAsPDF(campaign, options);
        break;
      case 'excel':
        await this.exportAsExcel(campaign, options);
        break;
      case 'csv':
        this.exportAsCSV(campaign);
        break;
      case 'json':
        this.exportAsJSON(campaign);
        break;
    }
  }

  // Export multiple campaigns
  async exportMultipleCampaigns(campaigns: CampaignExportData[], options: ExportOptions): Promise<void> {
    if (options.format === 'pdf') {
      await this.exportMultipleAsPDF(campaigns, options);
    } else if (options.format === 'excel') {
      await this.exportMultipleAsExcel(campaigns, options);
    } else {
      // For CSV/JSON, export as array
      const filename = `iverton-campaigns-report-${new Date().toISOString().split('T')[0]}`;
      if (options.format === 'json') {
        const exportData = {
          reportInfo: {
            generator: 'Iverton AI Campaign Manager',
            generatedAt: new Date().toISOString(),
            totalCampaigns: campaigns.length,
          },
          campaigns
        };
        this.downloadBlob(JSON.stringify(exportData, null, 2), `${filename}.json`, 'application/json');
      } else {
        this.exportMultipleAsCSV(campaigns);
      }
    }
  }

  // PDF Export - Single Campaign
  private async exportAsPDF(campaign: CampaignExportData, options: ExportOptions): Promise<void> {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 15;
    let yPos = margin;

    // Colors
    const purple = [124, 58, 237];
    const darkGray = [31, 41, 55];
    const lightGray = [156, 163, 175];
    const green = [34, 197, 94];
    const red = [239, 68, 68];

    // Helper functions
    const addText = (text: string, x: number, y: number, size: number, color: number[], bold: boolean = false) => {
      pdf.setFontSize(size);
      pdf.setTextColor(color[0], color[1], color[2]);
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.text(text, x, y);
    };

    const addLine = (y: number) => {
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, y, pageWidth - margin, y);
    };

    // ===== HEADER =====
    // Background header bar
    pdf.setFillColor(purple[0], purple[1], purple[2]);
    pdf.rect(0, 0, pageWidth, 40, 'F');

    // Title - Iverton AI branding
    addText('IVERTON AI', margin, 15, 18, [255, 255, 255], true);
    addText('Campaign Performance Report', margin, 25, 12, [255, 255, 255]);
    addText(campaign.name, margin, 33, 10, [255, 255, 255]);

    // Report date
    const reportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    addText(`Generated: ${reportDate}`, pageWidth - margin - 55, 18, 9, [255, 255, 255]);

    yPos = 50;

    // ===== CAMPAIGN OVERVIEW =====
    addText('CAMPAIGN OVERVIEW', margin, yPos, 12, darkGray, true);
    yPos += 8;
    addLine(yPos);
    yPos += 8;

    // Overview grid
    const overviewData = [
      ['Platform', this.formatPlatform(campaign.platform)],
      ['Status', campaign.status.toUpperCase()],
      ['Objective', this.formatObjective(campaign.objective)],
      ['Budget Type', campaign.budget.type === 'daily' ? 'Daily Budget' : 'Lifetime Budget'],
      ['Total Budget', this.formatCurrency(campaign.budget.amount)],
      ['Start Date', this.formatDate(campaign.schedule.startDate)],
      ['End Date', campaign.schedule.endDate ? this.formatDate(campaign.schedule.endDate) : 'Ongoing'],
    ];

    const colWidth = (pageWidth - margin * 2) / 2;
    overviewData.forEach((row, index) => {
      const x = index % 2 === 0 ? margin : margin + colWidth;
      const y = yPos + Math.floor(index / 2) * 8;
      addText(row[0] + ':', x, y, 9, lightGray);
      addText(row[1], x + 35, y, 9, darkGray, true);
    });

    yPos += Math.ceil(overviewData.length / 2) * 8 + 10;

    // ===== KEY METRICS =====
    addText('KEY PERFORMANCE METRICS', margin, yPos, 12, darkGray, true);
    yPos += 8;
    addLine(yPos);
    yPos += 10;

    // Metrics cards
    const metrics = [
      { label: 'Impressions', value: this.formatNumber(campaign.metrics.impressions), color: purple },
      { label: 'Clicks', value: this.formatNumber(campaign.metrics.clicks), color: purple },
      { label: 'CTR', value: `${campaign.metrics.ctr.toFixed(2)}%`, color: campaign.metrics.ctr > 2 ? green : red },
      { label: 'CPC', value: this.formatCurrency(campaign.metrics.cpc), color: campaign.metrics.cpc < 1 ? green : red },
      { label: 'Conversions', value: this.formatNumber(campaign.metrics.conversions), color: purple },
      { label: 'Conv. Rate', value: `${campaign.metrics.conversionRate.toFixed(2)}%`, color: campaign.metrics.conversionRate > 3 ? green : red },
      { label: 'Total Spend', value: this.formatCurrency(campaign.metrics.spend), color: darkGray },
      { label: 'ROAS', value: `${campaign.metrics.roas.toFixed(2)}x`, color: campaign.metrics.roas > 3 ? green : red },
    ];

    const cardWidth = (pageWidth - margin * 2 - 15) / 4;
    const cardHeight = 25;

    metrics.forEach((metric, index) => {
      const row = Math.floor(index / 4);
      const col = index % 4;
      const x = margin + col * (cardWidth + 5);
      const y = yPos + row * (cardHeight + 5);

      // Card background
      pdf.setFillColor(249, 250, 251);
      pdf.roundedRect(x, y, cardWidth, cardHeight, 3, 3, 'F');

      // Label
      addText(metric.label, x + 5, y + 8, 8, lightGray);
      // Value
      addText(metric.value, x + 5, y + 18, 11, metric.color, true);
    });

    yPos += 2 * (cardHeight + 5) + 15;

    // ===== BUDGET STATUS =====
    addText('BUDGET STATUS', margin, yPos, 12, darkGray, true);
    yPos += 8;
    addLine(yPos);
    yPos += 10;

    // Budget progress bar
    const budgetPercent = (campaign.budget.spent / campaign.budget.amount) * 100;
    const barWidth = pageWidth - margin * 2;
    const barHeight = 12;

    // Background bar
    pdf.setFillColor(229, 231, 235);
    pdf.roundedRect(margin, yPos, barWidth, barHeight, 2, 2, 'F');

    // Progress bar
    const progressColor = budgetPercent > 90 ? red : budgetPercent > 75 ? [251, 191, 36] : green;
    pdf.setFillColor(progressColor[0], progressColor[1], progressColor[2]);
    pdf.roundedRect(margin, yPos, barWidth * (budgetPercent / 100), barHeight, 2, 2, 'F');

    // Budget text
    yPos += barHeight + 8;
    addText(`Spent: ${this.formatCurrency(campaign.budget.spent)} (${budgetPercent.toFixed(1)}%)`, margin, yPos, 9, darkGray);
    addText(`Remaining: ${this.formatCurrency(campaign.budget.remaining)}`, pageWidth - margin - 50, yPos, 9, darkGray);

    yPos += 15;

    // ===== TARGETING (if included) =====
    if (options.includeTargeting && campaign.targeting) {
      addText('AUDIENCE TARGETING', margin, yPos, 12, darkGray, true);
      yPos += 8;
      addLine(yPos);
      yPos += 8;

      const targetingData = [
        ['Locations', campaign.targeting.locations.join(', ') || 'All'],
        ['Age Range', `${campaign.targeting.ageRange.min} - ${campaign.targeting.ageRange.max}`],
        ['Gender', campaign.targeting.gender || 'All'],
        ['Interests', campaign.targeting.interests.slice(0, 5).join(', ') || 'Broad'],
      ];

      targetingData.forEach((row) => {
        addText(row[0] + ':', margin, yPos, 9, lightGray);
        addText(row[1], margin + 30, yPos, 9, darkGray);
        yPos += 7;
      });

      yPos += 10;
    }

    // ===== CREATIVES PERFORMANCE (if included) =====
    if (options.includeCreatives && campaign.creatives && campaign.creatives.length > 0) {
      // Check if we need a new page
      if (yPos > pageHeight - 60) {
        pdf.addPage();
        yPos = margin;
      }

      addText('AD CREATIVES PERFORMANCE', margin, yPos, 12, darkGray, true);
      yPos += 8;
      addLine(yPos);
      yPos += 5;

      // Creatives table
      const creativesHeaders = ['Creative', 'Type', 'Impressions', 'Clicks', 'CTR'];
      const creativesData = campaign.creatives.map(creative => [
        creative.name,
        creative.type,
        this.formatNumber(creative.impressions),
        this.formatNumber(creative.clicks),
        `${creative.ctr.toFixed(2)}%`
      ]);
      yPos = drawTable(pdf, creativesHeaders, creativesData, yPos, margin, pageWidth);
      yPos += 15;
    }

    // ===== FOOTER =====
    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);

      // Footer line
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

      // Footer text
      addText('IvertonAI Campaign Report', margin, pageHeight - 8, 8, lightGray);
      addText(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, pageHeight - 8, 8, lightGray);

      // Confidential notice
      const confidentialX = (pageWidth - 40) / 2;
      addText('CONFIDENTIAL', confidentialX, pageHeight - 8, 8, lightGray);
    }

    // Save PDF
    const filename = `iverton-campaign-${campaign.name.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(filename);
  }

  // PDF Export - Multiple Campaigns
  private async exportMultipleAsPDF(campaigns: CampaignExportData[], options: ExportOptions): Promise<void> {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 15;
    let yPos = margin;

    const purple = [124, 58, 237];
    const darkGray = [31, 41, 55];
    const lightGray = [156, 163, 175];

    const addText = (text: string, x: number, y: number, size: number, color: number[], bold: boolean = false) => {
      pdf.setFontSize(size);
      pdf.setTextColor(color[0], color[1], color[2]);
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.text(text, x, y);
    };

    // ===== HEADER =====
    pdf.setFillColor(purple[0], purple[1], purple[2]);
    pdf.rect(0, 0, pageWidth, 40, 'F');

    // Title - Iverton AI branding
    addText('IVERTON AI', margin, 15, 18, [255, 255, 255], true);
    addText('Campaigns Overview Report', margin, 25, 12, [255, 255, 255]);
    addText(`${campaigns.length} Campaigns`, margin, 33, 10, [255, 255, 255]);

    const reportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    addText(`Generated: ${reportDate}`, pageWidth - margin - 55, 18, 9, [255, 255, 255]);

    yPos = 50;

    // ===== AGGREGATE METRICS =====
    addText('AGGREGATE PERFORMANCE', margin, yPos, 12, darkGray, true);
    yPos += 10;

    const totals = campaigns.reduce((acc, c) => ({
      spend: acc.spend + c.metrics.spend,
      impressions: acc.impressions + c.metrics.impressions,
      clicks: acc.clicks + c.metrics.clicks,
      conversions: acc.conversions + c.metrics.conversions,
    }), { spend: 0, impressions: 0, clicks: 0, conversions: 0 });

    const avgCTR = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
    const avgCPC = totals.clicks > 0 ? totals.spend / totals.clicks : 0;

    const summaryData = [
      ['Total Spend', this.formatCurrency(totals.spend)],
      ['Total Impressions', this.formatNumber(totals.impressions)],
      ['Total Clicks', this.formatNumber(totals.clicks)],
      ['Total Conversions', this.formatNumber(totals.conversions)],
      ['Average CTR', `${avgCTR.toFixed(2)}%`],
      ['Average CPC', this.formatCurrency(avgCPC)],
    ];

    const cardWidth = (pageWidth - margin * 2 - 10) / 3;
    const cardHeight = 22;

    summaryData.forEach((item, index) => {
      const row = Math.floor(index / 3);
      const col = index % 3;
      const x = margin + col * (cardWidth + 5);
      const y = yPos + row * (cardHeight + 5);

      pdf.setFillColor(249, 250, 251);
      pdf.roundedRect(x, y, cardWidth, cardHeight, 3, 3, 'F');

      addText(item[0], x + 5, y + 8, 8, lightGray);
      addText(item[1], x + 5, y + 17, 10, darkGray, true);
    });

    yPos += 2 * (cardHeight + 5) + 15;

    // ===== CAMPAIGNS TABLE =====
    addText('CAMPAIGNS BREAKDOWN', margin, yPos, 12, darkGray, true);
    yPos += 10;

    const campaignHeaders = ['Campaign', 'Platform', 'Status', 'Spend', 'Clicks', 'Conv.', 'ROAS'];
    const campaignData = campaigns.map(c => [
      c.name.length > 20 ? c.name.substring(0, 18) + '...' : c.name,
      this.formatPlatform(c.platform),
      c.status.toUpperCase(),
      this.formatCurrency(c.metrics.spend),
      this.formatNumber(c.metrics.clicks),
      this.formatNumber(c.metrics.conversions),
      `${c.metrics.roas.toFixed(2)}x`
    ]);
    drawTable(pdf, campaignHeaders, campaignData, yPos, margin, pageWidth);

    // Footer
    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      addText('IvertonAI Campaign Report', margin, pageHeight - 8, 8, lightGray);
      addText(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, pageHeight - 8, 8, lightGray);
    }

    const filename = `iverton-campaigns-report-${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(filename);
  }

  // Excel Export
  private async exportAsExcel(campaign: CampaignExportData, options: ExportOptions): Promise<void> {
    const workbook = XLSX.utils.book_new();

    // Overview sheet
    const overviewData = [
      ['Campaign Report', ''],
      ['Generated', new Date().toLocaleString()],
      ['', ''],
      ['Campaign Details', ''],
      ['Name', campaign.name],
      ['Platform', this.formatPlatform(campaign.platform)],
      ['Status', campaign.status],
      ['Objective', campaign.objective],
      ['Budget Type', campaign.budget.type],
      ['Budget Amount', campaign.budget.amount],
      ['Budget Spent', campaign.budget.spent],
      ['Start Date', campaign.schedule.startDate],
      ['End Date', campaign.schedule.endDate || 'Ongoing'],
    ];
    const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
    XLSX.utils.book_append_sheet(workbook, overviewSheet, 'Overview');

    // Metrics sheet
    const metricsData = [
      ['Metric', 'Value'],
      ['Impressions', campaign.metrics.impressions],
      ['Clicks', campaign.metrics.clicks],
      ['CTR (%)', campaign.metrics.ctr],
      ['CPC', campaign.metrics.cpc],
      ['Conversions', campaign.metrics.conversions],
      ['Conversion Rate (%)', campaign.metrics.conversionRate],
      ['Total Spend', campaign.metrics.spend],
      ['ROAS', campaign.metrics.roas],
    ];
    const metricsSheet = XLSX.utils.aoa_to_sheet(metricsData);
    XLSX.utils.book_append_sheet(workbook, metricsSheet, 'Metrics');

    // Targeting sheet
    if (options.includeTargeting && campaign.targeting) {
      const targetingData = [
        ['Targeting Settings', ''],
        ['Locations', campaign.targeting.locations.join(', ')],
        ['Age Min', campaign.targeting.ageRange.min],
        ['Age Max', campaign.targeting.ageRange.max],
        ['Gender', campaign.targeting.gender],
        ['Interests', campaign.targeting.interests.join(', ')],
      ];
      const targetingSheet = XLSX.utils.aoa_to_sheet(targetingData);
      XLSX.utils.book_append_sheet(workbook, targetingSheet, 'Targeting');
    }

    // Creatives sheet
    if (options.includeCreatives && campaign.creatives) {
      const creativesData = [
        ['Name', 'Type', 'Headline', 'Impressions', 'Clicks', 'CTR (%)'],
        ...campaign.creatives.map(c => [c.name, c.type, c.headline, c.impressions, c.clicks, c.ctr])
      ];
      const creativesSheet = XLSX.utils.aoa_to_sheet(creativesData);
      XLSX.utils.book_append_sheet(workbook, creativesSheet, 'Creatives');
    }

    const filename = `iverton-campaign-${campaign.name.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.xlsx`;
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.downloadBlob(excelBuffer, filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  // Multiple campaigns Excel
  private async exportMultipleAsExcel(campaigns: CampaignExportData[], options: ExportOptions): Promise<void> {
    const workbook = XLSX.utils.book_new();

    // Summary sheet
    const summaryData = [
      ['Campaigns Report', ''],
      ['Generated', new Date().toLocaleString()],
      ['Total Campaigns', campaigns.length],
      ['', ''],
      ['Campaign', 'Platform', 'Status', 'Budget', 'Spend', 'Impressions', 'Clicks', 'CTR', 'Conversions', 'ROAS'],
      ...campaigns.map(c => [
        c.name,
        c.platform,
        c.status,
        c.budget.amount,
        c.metrics.spend,
        c.metrics.impressions,
        c.metrics.clicks,
        c.metrics.ctr,
        c.metrics.conversions,
        c.metrics.roas
      ])
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    const filename = `iverton-campaigns-report-${new Date().toISOString().split('T')[0]}.xlsx`;
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.downloadBlob(excelBuffer, filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  // CSV Export
  private exportAsCSV(campaign: CampaignExportData): void {
    const headers = ['Metric', 'Value'];
    const rows = [
      ['Campaign Name', campaign.name],
      ['Platform', campaign.platform],
      ['Status', campaign.status],
      ['Objective', campaign.objective],
      ['Budget', campaign.budget.amount.toString()],
      ['Spent', campaign.metrics.spend.toString()],
      ['Impressions', campaign.metrics.impressions.toString()],
      ['Clicks', campaign.metrics.clicks.toString()],
      ['CTR', campaign.metrics.ctr.toString()],
      ['CPC', campaign.metrics.cpc.toString()],
      ['Conversions', campaign.metrics.conversions.toString()],
      ['Conversion Rate', campaign.metrics.conversionRate.toString()],
      ['ROAS', campaign.metrics.roas.toString()],
    ];

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const filename = `iverton-campaign-${campaign.name.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.csv`;
    this.downloadBlob(csvContent, filename, 'text/csv');
  }

  // Multiple CSV
  private exportMultipleAsCSV(campaigns: CampaignExportData[]): void {
    const headers = ['Name', 'Platform', 'Status', 'Budget', 'Spend', 'Impressions', 'Clicks', 'CTR', 'Conversions', 'ROAS'];
    const rows = campaigns.map(c => [
      c.name,
      c.platform,
      c.status,
      c.budget.amount.toString(),
      c.metrics.spend.toString(),
      c.metrics.impressions.toString(),
      c.metrics.clicks.toString(),
      c.metrics.ctr.toString(),
      c.metrics.conversions.toString(),
      c.metrics.roas.toString(),
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const filename = `iverton-campaigns-report-${new Date().toISOString().split('T')[0]}.csv`;
    this.downloadBlob(csvContent, filename, 'text/csv');
  }

  // JSON Export
  private exportAsJSON(campaign: CampaignExportData): void {
    const exportData = {
      reportInfo: {
        generator: 'Iverton AI Campaign Manager',
        generatedAt: new Date().toISOString(),
      },
      campaign
    };
    const filename = `iverton-campaign-${campaign.name.replace(/[^a-z0-9]/gi, '_')}-${new Date().toISOString().split('T')[0]}.json`;
    this.downloadBlob(JSON.stringify(exportData, null, 2), filename, 'application/json');
  }

  // Utility methods
  private downloadBlob(content: string | ArrayBuffer, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  private formatNumber(value: number): string {
    return new Intl.NumberFormat('en-US').format(value);
  }

  private formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  private formatPlatform(platform: string): string {
    const platforms: Record<string, string> = {
      'google_ads': 'Google Ads',
      'facebook_ads': 'Facebook Ads',
      'instagram_ads': 'Instagram Ads',
      'linkedin_ads': 'LinkedIn Ads',
      'twitter_ads': 'Twitter Ads',
      'pinterest_ads': 'Pinterest Ads',
    };
    return platforms[platform] || platform;
  }

  private formatObjective(objective: string): string {
    const objectives: Record<string, string> = {
      'conversions': 'Conversions',
      'traffic': 'Website Traffic',
      'awareness': 'Brand Awareness',
      'engagement': 'Engagement',
      'leads': 'Lead Generation',
      'sales': 'Sales',
    };
    return objectives[objective] || objective;
  }
}

export const campaignExportService = new CampaignExportService();
export default campaignExportService;
