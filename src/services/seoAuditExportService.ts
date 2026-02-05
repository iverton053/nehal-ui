import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

// Export format type
export type SEOExportFormat = 'pdf' | 'csv' | 'excel' | 'json';

// SEO Audit Result Interface (matching the component)
interface SEOAuditResult {
  website_url: string;
  timestamp: string;
  scan_date: string;
  overallScore: number;
  overallHealth: string;
  seoScore: number;
  avgLoadTime: number;
  mobileScore: number;
  desktopScore: number;
  coreWebVitals: {
    fcp: number;
    lcp: number;
    tti: number;
    cls: number;
    tbt: number;
    speedIndex: number;
    fcpAssessment: string;
    lcpAssessment: string;
    clsAssessment: string;
    ttiAssessment: string;
  };
  performanceMetrics: {
    performance: number;
    seo: number;
    accessibility: number;
    bestPractices: number;
  };
  performanceInsights: {
    serverResponseTime: number;
    firstMeaningfulPaint: number;
    maxPotentialFID: number;
    domSize: number;
    networkRequests: number;
    totalByteWeight: number;
    totalByteWeightMB: number;
    mainThreadWork: number;
    bootupTime: number;
  };
  potentialSavings: {
    timeMs: number;
    timeSec: number;
    bytes: number;
    kb: number;
    mb: number;
  };
  issuesBreakdown: {
    critical: number;
    warning: number;
    passed: number;
    info: number;
  };
  linkAnalysis?: {
    totalChecked: number;
    working: number;
    broken: number;
    redirects: number;
    skipped: number;
    healthScore: number;
  };
  recommendations: Array<{
    priority: string;
    category: string;
    issue: string;
    recommendation: string;
    impact: string;
    estimatedImprovement?: string;
    topOffender?: string;
  }>;
  recommendationsSummary?: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  summary: {
    overallHealth: string;
    overallScore: number;
    criticalIssues: number;
    warningIssues: number;
    totalIssues: number;
    passedChecks: number;
  };
  _metadata?: {
    lighthouseVersion: string;
    totalAudits?: number;
  };
}

// Colors
const COLORS = {
  primary: [16, 185, 129] as [number, number, number],     // Green
  primaryDark: [5, 150, 105] as [number, number, number],
  secondary: [124, 58, 237] as [number, number, number],   // Purple
  dark: [17, 24, 39] as [number, number, number],
  gray: [107, 114, 128] as [number, number, number],
  lightGray: [156, 163, 175] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  red: [239, 68, 68] as [number, number, number],
  orange: [249, 115, 22] as [number, number, number],
  yellow: [234, 179, 8] as [number, number, number],
  green: [34, 197, 94] as [number, number, number],
  blue: [59, 130, 246] as [number, number, number],
  bgLight: [249, 250, 251] as [number, number, number],
};

class SEOAuditExportService {
  private pdf!: jsPDF;
  private pageWidth!: number;
  private pageHeight!: number;
  private margin = 15;
  private yPos = 0;

  // Main export method - supports multiple formats
  async exportAudit(result: SEOAuditResult, format: SEOExportFormat = 'pdf', clientName?: string): Promise<void> {
    switch (format) {
      case 'pdf':
        await this.exportAsPDF(result, clientName);
        break;
      case 'csv':
        this.exportAsCSV(result, clientName);
        break;
      case 'excel':
        this.exportAsExcel(result, clientName);
        break;
      case 'json':
        this.exportAsJSON(result, clientName);
        break;
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  // CSV Export
  private exportAsCSV(result: SEOAuditResult, clientName?: string): void {
    const csvData = [
      // Header info
      ['Iverton AI SEO Audit Report'],
      ['Website', result.website_url],
      ['Client', clientName || 'N/A'],
      ['Scan Date', result.scan_date || new Date().toLocaleDateString()],
      [''],
      // Overall Scores
      ['OVERALL SCORES'],
      ['Metric', 'Score'],
      ['Overall Score', result.overallScore],
      ['Overall Health', result.overallHealth],
      ['SEO Score', result.seoScore],
      ['Mobile Score', result.mobileScore],
      ['Desktop Score', result.desktopScore],
      ['Average Load Time', `${result.avgLoadTime}s`],
      [''],
      // Performance Metrics
      ['PERFORMANCE METRICS'],
      ['Metric', 'Score'],
      ['Performance', result.performanceMetrics.performance],
      ['SEO', result.performanceMetrics.seo],
      ['Accessibility', result.performanceMetrics.accessibility],
      ['Best Practices', result.performanceMetrics.bestPractices],
      [''],
      // Core Web Vitals
      ['CORE WEB VITALS'],
      ['Metric', 'Value', 'Assessment'],
      ['First Contentful Paint (FCP)', `${result.coreWebVitals.fcp}s`, result.coreWebVitals.fcpAssessment],
      ['Largest Contentful Paint (LCP)', `${result.coreWebVitals.lcp}s`, result.coreWebVitals.lcpAssessment],
      ['Time to Interactive (TTI)', `${result.coreWebVitals.tti}s`, result.coreWebVitals.ttiAssessment],
      ['Cumulative Layout Shift (CLS)', result.coreWebVitals.cls, result.coreWebVitals.clsAssessment],
      ['Total Blocking Time (TBT)', `${result.coreWebVitals.tbt}ms`, ''],
      ['Speed Index', `${result.coreWebVitals.speedIndex}s`, ''],
      [''],
      // Issues Breakdown
      ['ISSUES BREAKDOWN'],
      ['Type', 'Count'],
      ['Critical', result.issuesBreakdown.critical],
      ['Warning', result.issuesBreakdown.warning],
      ['Passed', result.issuesBreakdown.passed],
      ['Info', result.issuesBreakdown.info],
      [''],
      // Performance Insights
      ['PERFORMANCE INSIGHTS'],
      ['Metric', 'Value'],
      ['Server Response Time', `${result.performanceInsights.serverResponseTime}ms`],
      ['Network Requests', result.performanceInsights.networkRequests],
      ['Total Page Size', `${result.performanceInsights.totalByteWeightMB} MB`],
      ['DOM Size', result.performanceInsights.domSize],
      ['Main Thread Work', `${result.performanceInsights.mainThreadWork}ms`],
      ['JS Boot Time', `${result.performanceInsights.bootupTime}ms`],
    ];

    // Add Link Analysis if available
    if (result.linkAnalysis && result.linkAnalysis.totalChecked > 0) {
      csvData.push(
        [''],
        ['LINK ANALYSIS'],
        ['Metric', 'Value'],
        ['Total Links Checked', result.linkAnalysis.totalChecked],
        ['Working Links', result.linkAnalysis.working],
        ['Broken Links', result.linkAnalysis.broken],
        ['Redirects', result.linkAnalysis.redirects],
        ['Health Score', `${result.linkAnalysis.healthScore}%`]
      );
    }

    // Add Recommendations
    if (result.recommendations && result.recommendations.length > 0) {
      csvData.push(
        [''],
        ['RECOMMENDATIONS'],
        ['Priority', 'Category', 'Issue', 'Recommendation', 'Impact']
      );
      result.recommendations.forEach(rec => {
        csvData.push([rec.priority, rec.category, rec.issue, rec.recommendation, rec.impact || '']);
      });
    }

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const sanitizedUrl = result.website_url.replace(/[^a-z0-9]/gi, '-').substring(0, 30);
    const filename = `iverton-seo-audit-${sanitizedUrl}-${new Date().toISOString().split('T')[0]}.csv`;
    this.downloadBlob(blob, filename);
  }

  // Excel Export
  private exportAsExcel(result: SEOAuditResult, clientName?: string): void {
    const workbook = XLSX.utils.book_new();

    // Overview sheet
    const overviewData = [
      ['Iverton AI SEO Audit Report'],
      ['Website', result.website_url],
      ['Client', clientName || 'N/A'],
      ['Scan Date', result.scan_date || new Date().toLocaleDateString()],
      [''],
      ['OVERALL SCORES'],
      ['Metric', 'Score'],
      ['Overall Score', result.overallScore],
      ['Overall Health', result.overallHealth],
      ['SEO Score', result.seoScore],
      ['Mobile Score', result.mobileScore],
      ['Desktop Score', result.desktopScore],
    ];
    const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
    XLSX.utils.book_append_sheet(workbook, overviewSheet, 'Overview');

    // Core Web Vitals sheet
    const cwvData = [
      ['CORE WEB VITALS'],
      ['Metric', 'Value', 'Assessment'],
      ['First Contentful Paint (FCP)', `${result.coreWebVitals.fcp}s`, result.coreWebVitals.fcpAssessment],
      ['Largest Contentful Paint (LCP)', `${result.coreWebVitals.lcp}s`, result.coreWebVitals.lcpAssessment],
      ['Time to Interactive (TTI)', `${result.coreWebVitals.tti}s`, result.coreWebVitals.ttiAssessment],
      ['Cumulative Layout Shift (CLS)', result.coreWebVitals.cls, result.coreWebVitals.clsAssessment],
      ['Total Blocking Time (TBT)', `${result.coreWebVitals.tbt}ms`, ''],
      ['Speed Index', `${result.coreWebVitals.speedIndex}s`, ''],
    ];
    const cwvSheet = XLSX.utils.aoa_to_sheet(cwvData);
    XLSX.utils.book_append_sheet(workbook, cwvSheet, 'Core Web Vitals');

    // Performance Metrics sheet
    const perfData = [
      ['PERFORMANCE METRICS'],
      ['Metric', 'Score'],
      ['Performance', result.performanceMetrics.performance],
      ['SEO', result.performanceMetrics.seo],
      ['Accessibility', result.performanceMetrics.accessibility],
      ['Best Practices', result.performanceMetrics.bestPractices],
      [''],
      ['PERFORMANCE INSIGHTS'],
      ['Server Response Time', `${result.performanceInsights.serverResponseTime}ms`],
      ['Network Requests', result.performanceInsights.networkRequests],
      ['Total Page Size', `${result.performanceInsights.totalByteWeightMB} MB`],
      ['DOM Size', result.performanceInsights.domSize],
      ['Main Thread Work', `${result.performanceInsights.mainThreadWork}ms`],
      ['JS Boot Time', `${result.performanceInsights.bootupTime}ms`],
    ];
    const perfSheet = XLSX.utils.aoa_to_sheet(perfData);
    XLSX.utils.book_append_sheet(workbook, perfSheet, 'Performance');

    // Issues sheet
    const issuesData = [
      ['ISSUES BREAKDOWN'],
      ['Type', 'Count'],
      ['Critical', result.issuesBreakdown.critical],
      ['Warning', result.issuesBreakdown.warning],
      ['Passed', result.issuesBreakdown.passed],
      ['Info', result.issuesBreakdown.info],
    ];
    const issuesSheet = XLSX.utils.aoa_to_sheet(issuesData);
    XLSX.utils.book_append_sheet(workbook, issuesSheet, 'Issues');

    // Recommendations sheet
    if (result.recommendations && result.recommendations.length > 0) {
      const recData = [
        ['Priority', 'Category', 'Issue', 'Recommendation', 'Impact', 'Estimated Improvement'],
        ...result.recommendations.map(rec => [
          rec.priority,
          rec.category,
          rec.issue,
          rec.recommendation,
          rec.impact || '',
          rec.estimatedImprovement || ''
        ])
      ];
      const recSheet = XLSX.utils.aoa_to_sheet(recData);
      XLSX.utils.book_append_sheet(workbook, recSheet, 'Recommendations');
    }

    // Link Analysis sheet (if available)
    if (result.linkAnalysis && result.linkAnalysis.totalChecked > 0) {
      const linkData = [
        ['LINK ANALYSIS'],
        ['Metric', 'Value'],
        ['Total Links Checked', result.linkAnalysis.totalChecked],
        ['Working Links', result.linkAnalysis.working],
        ['Broken Links', result.linkAnalysis.broken],
        ['Redirects', result.linkAnalysis.redirects],
        ['Skipped', result.linkAnalysis.skipped],
        ['Health Score', `${result.linkAnalysis.healthScore}%`],
      ];
      const linkSheet = XLSX.utils.aoa_to_sheet(linkData);
      XLSX.utils.book_append_sheet(workbook, linkSheet, 'Link Analysis');
    }

    const sanitizedUrl = result.website_url.replace(/[^a-z0-9]/gi, '-').substring(0, 30);
    const filename = `iverton-seo-audit-${sanitizedUrl}-${new Date().toISOString().split('T')[0]}.xlsx`;
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    this.downloadBlob(blob, filename);
  }

  // JSON Export
  private exportAsJSON(result: SEOAuditResult, clientName?: string): void {
    const exportData = {
      reportInfo: {
        generator: 'Iverton AI SEO Audit',
        generatedAt: new Date().toISOString(),
        clientName: clientName || null,
      },
      ...result
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const sanitizedUrl = result.website_url.replace(/[^a-z0-9]/gi, '-').substring(0, 30);
    const filename = `iverton-seo-audit-${sanitizedUrl}-${new Date().toISOString().split('T')[0]}.json`;
    this.downloadBlob(blob, filename);
  }

  // Helper to download blob
  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Helper to get score color
  private getScoreColor(score: number): [number, number, number] {
    if (score >= 90) return COLORS.green;
    if (score >= 70) return COLORS.yellow;
    if (score >= 50) return COLORS.orange;
    return COLORS.red;
  }

  // Helper to get assessment color
  private getAssessmentColor(assessment: string): [number, number, number] {
    switch (assessment.toLowerCase()) {
      case 'good': return COLORS.green;
      case 'needs improvement': return COLORS.yellow;
      case 'poor': return COLORS.red;
      default: return COLORS.gray;
    }
  }

  // Helper to get priority color
  private getPriorityColor(priority: string): [number, number, number] {
    switch (priority.toLowerCase()) {
      case 'critical': return COLORS.red;
      case 'high': return COLORS.orange;
      case 'medium': return COLORS.yellow;
      case 'low': return COLORS.blue;
      default: return COLORS.gray;
    }
  }

  // Add text helper
  private addText(
    text: string,
    x: number,
    y: number,
    size: number,
    color: [number, number, number],
    bold: boolean = false
  ): void {
    this.pdf.setFontSize(size);
    this.pdf.setTextColor(color[0], color[1], color[2]);
    this.pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    this.pdf.text(text, x, y);
  }

  // Add section header
  private addSectionHeader(title: string): void {
    if (this.yPos > this.pageHeight - 40) {
      this.pdf.addPage();
      this.yPos = this.margin;
    }

    this.yPos += 5;
    this.addText(title, this.margin, this.yPos, 12, COLORS.dark, true);
    this.yPos += 3;
    this.pdf.setDrawColor(229, 231, 235);
    this.pdf.line(this.margin, this.yPos, this.pageWidth - this.margin, this.yPos);
    this.yPos += 8;
  }

  // Draw circular score gauge (simplified as arc + text)
  private drawScoreGauge(
    x: number,
    y: number,
    score: number,
    label: string,
    size: number = 25
  ): void {
    const color = this.getScoreColor(score);

    // Background circle
    this.pdf.setDrawColor(229, 231, 235);
    this.pdf.setLineWidth(2);
    this.pdf.circle(x, y, size, 'S');

    // Score arc (simplified as filled arc)
    this.pdf.setDrawColor(color[0], color[1], color[2]);
    this.pdf.setLineWidth(3);

    // Draw partial circle based on score (simplified)
    const startAngle = -90;
    const endAngle = startAngle + (score / 100) * 360;

    // Draw arc segments
    const segments = Math.max(1, Math.floor(score / 10));
    for (let i = 0; i < segments; i++) {
      const a1 = ((startAngle + (i * 36)) * Math.PI) / 180;
      const a2 = ((startAngle + ((i + 1) * 36)) * Math.PI) / 180;
      const x1 = x + size * Math.cos(a1);
      const y1 = y + size * Math.sin(a1);
      const x2 = x + size * Math.cos(a2);
      const y2 = y + size * Math.sin(a2);
      this.pdf.line(x1, y1, x2, y2);
    }

    // Score text
    this.addText(score.toString(), x - (score >= 100 ? 8 : score >= 10 ? 5 : 3), y + 4, 14, color, true);

    // Label
    this.addText(label, x - (label.length * 1.5), y + size + 8, 8, COLORS.gray);
  }

  // Draw metric card
  private drawMetricCard(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    value: string,
    color: [number, number, number] = COLORS.dark
  ): void {
    // Background
    this.pdf.setFillColor(COLORS.bgLight[0], COLORS.bgLight[1], COLORS.bgLight[2]);
    this.pdf.roundedRect(x, y, width, height, 2, 2, 'F');

    // Label
    this.addText(label, x + 5, y + 10, 8, COLORS.gray);

    // Value
    this.addText(value, x + 5, y + 20, 11, color, true);
  }

  // Draw issue count card
  private drawIssueCard(
    x: number,
    y: number,
    width: number,
    count: number,
    label: string,
    color: [number, number, number]
  ): void {
    const height = 28;

    // Background with subtle color
    this.pdf.setFillColor(color[0], color[1], color[2]);
    this.pdf.setGlobalAlpha?.(0.1);
    this.pdf.roundedRect(x, y, width, height, 2, 2, 'F');
    this.pdf.setGlobalAlpha?.(1);

    // Border
    this.pdf.setDrawColor(color[0], color[1], color[2]);
    this.pdf.setLineWidth(0.5);
    this.pdf.roundedRect(x, y, width, height, 2, 2, 'S');

    // Count
    this.addText(count.toString(), x + width / 2 - 5, y + 14, 14, color, true);

    // Label
    this.addText(label, x + width / 2 - (label.length * 1.5), y + 23, 8, COLORS.gray);
  }

  // Main export function
  async exportAsPDF(result: SEOAuditResult, clientName?: string): Promise<void> {
    this.pdf = new jsPDF('p', 'mm', 'a4');
    this.pageWidth = this.pdf.internal.pageSize.width;
    this.pageHeight = this.pdf.internal.pageSize.height;
    this.yPos = this.margin;

    // ===== HEADER =====
    this.pdf.setFillColor(COLORS.primary[0], COLORS.primary[1], COLORS.primary[2]);
    this.pdf.rect(0, 0, this.pageWidth, 45, 'F');

    // Title
    this.addText('SEO AUDIT REPORT', this.margin, 18, 18, COLORS.white, true);

    // Website URL
    const displayUrl = result.website_url.length > 50
      ? result.website_url.substring(0, 47) + '...'
      : result.website_url;
    this.addText(displayUrl, this.margin, 28, 11, COLORS.white);

    // Client name if provided
    if (clientName) {
      this.addText(`Client: ${clientName}`, this.margin, 36, 9, COLORS.white);
    }

    // Report date
    this.addText(
      `Generated: ${result.scan_date || new Date().toLocaleDateString()}`,
      this.pageWidth - this.margin - 55,
      18,
      9,
      COLORS.white
    );

    // Overall Health Badge
    const healthColor = this.getScoreColor(result.overallScore);
    this.pdf.setFillColor(healthColor[0], healthColor[1], healthColor[2]);
    this.pdf.roundedRect(this.pageWidth - this.margin - 55, 25, 55, 15, 2, 2, 'F');
    this.addText(result.overallHealth, this.pageWidth - this.margin - 40, 35, 10, COLORS.white, true);

    this.yPos = 55;

    // ===== OVERALL SCORE SECTION =====
    this.addSectionHeader('OVERALL PERFORMANCE');

    // Score gauges row
    const gaugeY = this.yPos + 25;
    const gaugeSpacing = (this.pageWidth - this.margin * 2) / 5;

    this.drawScoreGauge(this.margin + gaugeSpacing * 0.5, gaugeY, result.overallScore, 'Overall', 20);
    this.drawScoreGauge(this.margin + gaugeSpacing * 1.5, gaugeY, result.seoScore, 'SEO', 20);
    this.drawScoreGauge(this.margin + gaugeSpacing * 2.5, gaugeY, result.performanceMetrics.performance, 'Performance', 20);
    this.drawScoreGauge(this.margin + gaugeSpacing * 3.5, gaugeY, result.mobileScore, 'Mobile', 20);
    this.drawScoreGauge(this.margin + gaugeSpacing * 4.5, gaugeY, result.desktopScore, 'Desktop', 20);

    this.yPos = gaugeY + 45;

    // ===== ISSUES BREAKDOWN =====
    this.addSectionHeader('ISSUES BREAKDOWN');

    const issueCardWidth = (this.pageWidth - this.margin * 2 - 15) / 4;
    const issueY = this.yPos;

    this.drawIssueCard(this.margin, issueY, issueCardWidth, result.issuesBreakdown.critical, 'Critical', COLORS.red);
    this.drawIssueCard(this.margin + issueCardWidth + 5, issueY, issueCardWidth, result.issuesBreakdown.warning, 'Warning', COLORS.orange);
    this.drawIssueCard(this.margin + (issueCardWidth + 5) * 2, issueY, issueCardWidth, result.issuesBreakdown.passed, 'Passed', COLORS.green);
    this.drawIssueCard(this.margin + (issueCardWidth + 5) * 3, issueY, issueCardWidth, result.issuesBreakdown.info, 'Info', COLORS.blue);

    this.yPos = issueY + 38;

    // ===== CORE WEB VITALS =====
    this.addSectionHeader('CORE WEB VITALS');

    const cwvCardWidth = (this.pageWidth - this.margin * 2 - 10) / 3;
    const cwvCardHeight = 28;
    let cwvY = this.yPos;

    // Row 1
    this.drawMetricCard(
      this.margin, cwvY, cwvCardWidth, cwvCardHeight,
      'First Contentful Paint (FCP)',
      `${result.coreWebVitals.fcp}s`,
      this.getAssessmentColor(result.coreWebVitals.fcpAssessment)
    );
    this.drawMetricCard(
      this.margin + cwvCardWidth + 5, cwvY, cwvCardWidth, cwvCardHeight,
      'Largest Contentful Paint (LCP)',
      `${result.coreWebVitals.lcp}s`,
      this.getAssessmentColor(result.coreWebVitals.lcpAssessment)
    );
    this.drawMetricCard(
      this.margin + (cwvCardWidth + 5) * 2, cwvY, cwvCardWidth, cwvCardHeight,
      'Time to Interactive (TTI)',
      `${result.coreWebVitals.tti}s`,
      this.getAssessmentColor(result.coreWebVitals.ttiAssessment)
    );

    cwvY += cwvCardHeight + 5;

    // Row 2
    this.drawMetricCard(
      this.margin, cwvY, cwvCardWidth, cwvCardHeight,
      'Cumulative Layout Shift (CLS)',
      `${result.coreWebVitals.cls}`,
      this.getAssessmentColor(result.coreWebVitals.clsAssessment)
    );
    this.drawMetricCard(
      this.margin + cwvCardWidth + 5, cwvY, cwvCardWidth, cwvCardHeight,
      'Total Blocking Time (TBT)',
      `${result.coreWebVitals.tbt}ms`
    );
    this.drawMetricCard(
      this.margin + (cwvCardWidth + 5) * 2, cwvY, cwvCardWidth, cwvCardHeight,
      'Speed Index',
      `${result.coreWebVitals.speedIndex}s`
    );

    this.yPos = cwvY + cwvCardHeight + 10;

    // ===== PERFORMANCE INSIGHTS =====
    this.addSectionHeader('PERFORMANCE INSIGHTS');

    const piCardWidth = (this.pageWidth - this.margin * 2 - 10) / 3;
    const piCardHeight = 25;
    let piY = this.yPos;

    // Row 1
    this.drawMetricCard(this.margin, piY, piCardWidth, piCardHeight, 'Server Response', `${result.performanceInsights.serverResponseTime}ms`);
    this.drawMetricCard(this.margin + piCardWidth + 5, piY, piCardWidth, piCardHeight, 'Network Requests', `${result.performanceInsights.networkRequests}`);
    this.drawMetricCard(this.margin + (piCardWidth + 5) * 2, piY, piCardWidth, piCardHeight, 'Total Size', `${result.performanceInsights.totalByteWeightMB} MB`);

    piY += piCardHeight + 5;

    // Row 2
    this.drawMetricCard(this.margin, piY, piCardWidth, piCardHeight, 'DOM Size', `${result.performanceInsights.domSize}`);
    this.drawMetricCard(this.margin + piCardWidth + 5, piY, piCardWidth, piCardHeight, 'Main Thread Work', `${result.performanceInsights.mainThreadWork}ms`);
    this.drawMetricCard(this.margin + (piCardWidth + 5) * 2, piY, piCardWidth, piCardHeight, 'JS Boot Time', `${result.performanceInsights.bootupTime}ms`);

    this.yPos = piY + piCardHeight + 10;

    // ===== LINK ANALYSIS (if available) =====
    if (result.linkAnalysis && result.linkAnalysis.totalChecked > 0) {
      this.addSectionHeader('LINK ANALYSIS');

      const laCardWidth = (this.pageWidth - this.margin * 2 - 15) / 4;
      const laY = this.yPos;

      this.drawMetricCard(this.margin, laY, laCardWidth, 25, 'Working', `${result.linkAnalysis.working}`, COLORS.green);
      this.drawMetricCard(this.margin + laCardWidth + 5, laY, laCardWidth, 25, 'Broken', `${result.linkAnalysis.broken}`, COLORS.red);
      this.drawMetricCard(this.margin + (laCardWidth + 5) * 2, laY, laCardWidth, 25, 'Redirects', `${result.linkAnalysis.redirects}`, COLORS.yellow);
      this.drawMetricCard(this.margin + (laCardWidth + 5) * 3, laY, laCardWidth, 25, 'Health Score', `${result.linkAnalysis.healthScore}%`, this.getScoreColor(result.linkAnalysis.healthScore));

      this.yPos = laY + 35;
    }

    // ===== POTENTIAL SAVINGS =====
    if (result.potentialSavings.timeSec > 0 || result.potentialSavings.mb > 0) {
      this.addSectionHeader('POTENTIAL SAVINGS');

      this.pdf.setFillColor(COLORS.green[0], COLORS.green[1], COLORS.green[2]);
      this.pdf.setGlobalAlpha?.(0.1);
      this.pdf.roundedRect(this.margin, this.yPos, this.pageWidth - this.margin * 2, 30, 3, 3, 'F');
      this.pdf.setGlobalAlpha?.(1);

      if (result.potentialSavings.timeSec > 0) {
        this.addText(`${result.potentialSavings.timeSec}s`, this.margin + 20, this.yPos + 15, 16, COLORS.green, true);
        this.addText('Time Saved', this.margin + 20, this.yPos + 24, 9, COLORS.gray);
      }

      if (result.potentialSavings.mb > 0) {
        this.addText(`${result.potentialSavings.mb} MB`, this.margin + 80, this.yPos + 15, 16, COLORS.green, true);
        this.addText('Size Reduced', this.margin + 80, this.yPos + 24, 9, COLORS.gray);
      }

      this.yPos += 40;
    }

    // ===== RECOMMENDATIONS (New Page) =====
    if (result.recommendations && result.recommendations.length > 0) {
      this.pdf.addPage();
      this.yPos = this.margin;

      this.addSectionHeader('RECOMMENDATIONS');

      // Summary counts
      const recSummary = result.recommendationsSummary || {
        critical: result.recommendations.filter(r => r.priority === 'critical').length,
        high: result.recommendations.filter(r => r.priority === 'high').length,
        medium: result.recommendations.filter(r => r.priority === 'medium').length,
        low: result.recommendations.filter(r => r.priority === 'low').length,
      };

      this.addText(
        `${recSummary.critical} Critical | ${recSummary.high} High | ${recSummary.medium} Medium | ${recSummary.low} Low`,
        this.margin,
        this.yPos,
        9,
        COLORS.gray
      );
      this.yPos += 10;

      // List recommendations
      result.recommendations.forEach((rec, index) => {
        if (this.yPos > this.pageHeight - 50) {
          this.pdf.addPage();
          this.yPos = this.margin;
        }

        const priorityColor = this.getPriorityColor(rec.priority);

        // Priority badge
        this.pdf.setFillColor(priorityColor[0], priorityColor[1], priorityColor[2]);
        this.pdf.roundedRect(this.margin, this.yPos, 45, 6, 1, 1, 'F');
        this.addText(rec.priority.toUpperCase(), this.margin + 3, this.yPos + 4.5, 7, COLORS.white, true);

        // Category
        this.addText(rec.category, this.margin + 50, this.yPos + 4.5, 7, COLORS.gray);

        this.yPos += 10;

        // Issue title
        const issueText = rec.issue.length > 80 ? rec.issue.substring(0, 77) + '...' : rec.issue;
        this.addText(`${index + 1}. ${issueText}`, this.margin, this.yPos, 10, COLORS.dark, true);
        this.yPos += 6;

        // Recommendation
        const recText = rec.recommendation.length > 100 ? rec.recommendation.substring(0, 97) + '...' : rec.recommendation;
        this.addText(recText, this.margin + 5, this.yPos, 9, COLORS.gray);
        this.yPos += 6;

        // Impact & Improvement
        let metaText = '';
        if (rec.impact) metaText += `Impact: ${rec.impact}`;
        if (rec.estimatedImprovement) metaText += ` | Savings: ${rec.estimatedImprovement}`;
        if (metaText) {
          this.addText(metaText, this.margin + 5, this.yPos, 8, COLORS.lightGray);
          this.yPos += 5;
        }

        this.yPos += 5;
      });
    }

    // ===== FOOTER on all pages =====
    const totalPages = this.pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      this.pdf.setPage(i);

      // Footer line
      this.pdf.setDrawColor(229, 231, 235);
      this.pdf.line(this.margin, this.pageHeight - 15, this.pageWidth - this.margin, this.pageHeight - 15);

      // Footer text
      this.addText('IvertonAI SEO Audit Report', this.margin, this.pageHeight - 8, 8, COLORS.lightGray);
      this.addText(`Page ${i} of ${totalPages}`, this.pageWidth - this.margin - 25, this.pageHeight - 8, 8, COLORS.lightGray);

      // Powered by
      this.addText('Powered by Google PageSpeed Insights', (this.pageWidth - 50) / 2, this.pageHeight - 8, 8, COLORS.lightGray);
    }

    // Save PDF
    const sanitizedUrl = result.website_url.replace(/[^a-z0-9]/gi, '-').substring(0, 30);
    const filename = `iverton-seo-audit-${sanitizedUrl}-${new Date().toISOString().split('T')[0]}.pdf`;
    this.pdf.save(filename);
  }
}

export const seoAuditExportService = new SEOAuditExportService();
export default seoAuditExportService;
