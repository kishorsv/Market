import { jsPDF } from 'jspdf';
import { AIReport, StockSummary } from '../types/stock';

/**
 * Generates and downloads an institutional-grade PDF dossier for an AI research report.
 */
export function exportReportToPdf(report: AIReport, stock?: StockSummary | null): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = margin;
      renderRunningHeader();
    }
  };

  const renderRunningHeader = () => {
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(margin, y, contentWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`NEXORA QUANTITATIVE DOSSIER • ${report.symbol} (${report.stockName})`, margin + 3, y + 5.5);

    const dateStr = new Date(report.generatedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    doc.setFont('helvetica', 'normal');
    doc.text(dateStr, pageWidth - margin - 3, y + 5.5, { align: 'right' });
    y += 12;
  };

  // -------------------------------------------------------------
  // Top Institutional Header Banner (Cover / Page 1)
  // -------------------------------------------------------------
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(margin, y, contentWidth, 38, 2, 2, 'F');

  // Brand accent bar on the left
  doc.setFillColor(59, 130, 246); // blue-500
  doc.rect(margin, y, 3, 38, 'F');

  // Subtitle / Organization
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(96, 165, 250); // blue-400
  doc.text('NEXORA CAPITAL INTELLIGENCE • QUANTITATIVE RESEARCH DOSSIER', margin + 7, y + 7);

  // Main Stock Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(`${report.stockName} (${report.symbol})`, margin + 7, y + 16);

  // Metadata Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184); // slate-400
  const currencyStr = stock?.currency ? `Currency: ${stock.currency}` : 'USD';
  const sectorStr = stock?.sector ? `Sector: ${stock.sector}` : '';
  doc.text(
    `Target Horizon: ${report.recommendationHorizon}  |  ${currencyStr}  ${sectorStr ? `|  ${sectorStr}` : ''}`,
    margin + 7,
    y + 22
  );

  // Right Side: Reference Price & Fundamental Health
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Reference Price', pageWidth - margin - 6, y + 10, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(`$${report.currentPrice.toFixed(2)}`, pageWidth - margin - 6, y + 18, { align: 'right' });

  // Fundamental Health Pill
  if (typeof report.fundamentalHealthScore === 'number') {
    doc.setFillColor(30, 41, 59); // slate-800
    doc.roundedRect(pageWidth - margin - 48, y + 23, 42, 9, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(52, 211, 153); // emerald-400
    doc.text(`Health Score: ${report.fundamentalHealthScore}/100`, pageWidth - margin - 27, y + 29, {
      align: 'center',
    });
  }

  // Date Tag on Bottom Left
  const fullDate = new Date(report.generatedAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${fullDate}`, margin + 7, y + 32);

  y += 44;

  // -------------------------------------------------------------
  // Section Helper
  // -------------------------------------------------------------
  const renderSectionHeader = (title: string, subtitle?: string, accentColor: [number, number, number] = [59, 130, 246]) => {
    ensureSpace(14);
    doc.setFillColor(...accentColor);
    doc.rect(margin, y, 2.5, 6.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42); // dark slate for heading
    doc.text(title.toUpperCase(), margin + 5, y + 5);

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(subtitle, pageWidth - margin, y + 5, { align: 'right' });
    }

    doc.setDrawColor(226, 232, 240); // slate-200 divider
    doc.setLineWidth(0.3);
    doc.line(margin, y + 8, pageWidth - margin, y + 8);
    y += 12;
  };

  // -------------------------------------------------------------
  // 1. Executive Investment Summary
  // -------------------------------------------------------------
  renderSectionHeader('1. Executive Investment Summary', 'Synthesized Thesis', [59, 130, 246]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85); // slate-700
  const summaryLines = doc.splitTextToSize(report.executiveSummary, contentWidth - 8);

  const summaryBoxHeight = summaryLines.length * 4.6 + 6;
  ensureSpace(summaryBoxHeight + 4);

  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, summaryBoxHeight, 1.5, 1.5, 'FD');

  doc.text(summaryLines, margin + 4, y + 5.5);
  y += summaryBoxHeight + 7;

  // -------------------------------------------------------------
  // 2. Technical Diagnostics & Key Levels
  // -------------------------------------------------------------
  if (report.technicalHighlights && report.technicalHighlights.length > 0) {
    renderSectionHeader('2. Key Technical Setup & Diagnostics', 'Levels & Signals', [14, 165, 233]);

    report.technicalHighlights.forEach((highlight) => {
      const bulletLines = doc.splitTextToSize(highlight, contentWidth - 14);
      const bulletHeight = bulletLines.length * 4.5 + 3;
      ensureSpace(bulletHeight + 2);

      // Bullet check indicator
      doc.setFillColor(236, 253, 245); // emerald-50
      doc.setDrawColor(167, 243, 208); // emerald-200
      doc.roundedRect(margin, y, contentWidth, bulletHeight, 1, 1, 'FD');

      doc.setFillColor(16, 185, 129); // emerald-500
      doc.circle(margin + 4, y + 3.5, 1.2, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(bulletLines, margin + 8, y + 4.2);

      y += bulletHeight + 2.5;
    });

    y += 4;
  }

  // -------------------------------------------------------------
  // 3. Machine Learning Ensemble Projections (Table)
  // -------------------------------------------------------------
  if (report.mlModelSignals && report.mlModelSignals.length > 0) {
    renderSectionHeader('3. Machine Learning Ensemble Projections', 'Multi-Architecture Consensus', [168, 85, 247]);

    const colModelX = margin + 3;
    const colSignalX = margin + 70;
    const colPriceX = margin + 115;
    const colAccX = margin + 155;

    // Table Header
    ensureSpace(12);
    doc.setFillColor(241, 245, 249); // slate-100
    doc.rect(margin, y, contentWidth, 7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('MODEL ARCHITECTURE', colModelX, y + 4.8);
    doc.text('SIGNAL', colSignalX, y + 4.8);
    doc.text('TARGET PRICE', colPriceX, y + 4.8);
    doc.text('HISTORICAL ACCURACY', colAccX, y + 4.8);
    y += 8;

    // Table Rows
    report.mlModelSignals.forEach((item, idx) => {
      ensureSpace(8);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 7, 'F');
      }

      // Model Name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(item.model, colModelX, y + 5);

      // Signal Pill
      const isBullish = item.signal.toUpperCase() === 'BULLISH';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      if (isBullish) {
        doc.setFillColor(220, 252, 231); // emerald-100
        doc.setTextColor(21, 128, 61); // emerald-700
      } else {
        doc.setFillColor(254, 226, 226); // rose-100
        doc.setTextColor(185, 28, 28); // rose-700
      }
      doc.roundedRect(colSignalX - 1, y + 1.2, 22, 5, 1, 1, 'F');
      doc.text(item.signal.toUpperCase(), colSignalX + 10, y + 4.8, { align: 'center' });

      // Target Price
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`$${item.targetPrice.toFixed(2)}`, colPriceX, y + 5);

      // Accuracy
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`${item.accuracy.toFixed(1)}%`, colAccX, y + 5);

      y += 7.5;
    });

    y += 5;
  }

  // -------------------------------------------------------------
  // 4. Quantitative & Macroeconomic Risk Factors
  // -------------------------------------------------------------
  if (report.riskFactors && report.riskFactors.length > 0) {
    renderSectionHeader('4. Quantitative & Macroeconomic Risk Factors', 'Tail Risk Assessment', [244, 63, 94]);

    report.riskFactors.forEach((risk) => {
      const riskLines = doc.splitTextToSize(risk, contentWidth - 14);
      const riskHeight = riskLines.length * 4.5 + 3;
      ensureSpace(riskHeight + 2);

      doc.setFillColor(255, 241, 242); // rose-50
      doc.setDrawColor(254, 205, 211); // rose-200
      doc.roundedRect(margin, y, contentWidth, riskHeight, 1, 1, 'FD');

      doc.setFillColor(244, 63, 94); // rose-500
      doc.circle(margin + 4, y + 3.5, 1.2, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(riskLines, margin + 8, y + 4.2);

      y += riskHeight + 2.5;
    });

    y += 4;
  }

  // -------------------------------------------------------------
  // 5. Sentiment & Market Context (if available)
  // -------------------------------------------------------------
  if (report.sentimentSummary) {
    renderSectionHeader('5. Sentiment & Market Flow Profile', 'NLP & News Analytics', [16, 185, 129]);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const sentLines = doc.splitTextToSize(report.sentimentSummary, contentWidth - 8);
    const sentHeight = sentLines.length * 4.5 + 6;
    ensureSpace(sentHeight + 4);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, sentHeight, 1.5, 1.5, 'FD');
    doc.text(sentLines, margin + 4, y + 5);
    y += sentHeight + 6;
  }

  // -------------------------------------------------------------
  // Compliance & Methodology Notice (Footer)
  // -------------------------------------------------------------
  const disclaimerText =
    report.disclaimer ||
    'This automated quantitative research dossier was synthesized for informational and analytical demonstration purposes only. Past performance and machine learning backtests are no guarantee of future returns. Not investment advice.';

  const discLines = doc.splitTextToSize(disclaimerText, contentWidth);
  const discHeight = discLines.length * 3.5 + 10;
  ensureSpace(discHeight + 6);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('COMPLIANCE & METHODOLOGY NOTICE:', margin, y + 2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(discLines, margin, y + 6);

  // -------------------------------------------------------------
  // Add Page Numbers to all pages
  // -------------------------------------------------------------
  const totalPages = doc.internal.pages.length - 1;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${p} of ${totalPages}  •  CONFIDENTIAL & PROPRIETARY  •  NEXORA AI QUANT SYSTEM`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  // Save / Trigger Download
  const filename = `${report.symbol}_AI_Research_Dossier_${new Date(report.generatedAt)
    .toISOString()
    .slice(0, 10)}.pdf`;
  doc.save(filename);
}
