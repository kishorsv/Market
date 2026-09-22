import { jsPDF } from 'jspdf';
import {
  StockSummary,
  PricePoint,
  StockPredictionResult,
  TimeFrame,
  ChartType,
  ModelType,
  PredictionHorizon,
} from '../types/stock';
import { IndicatorSettings } from '../context/AppContext';

export interface ExportAnalyticalViewParams {
  stock: StockSummary;
  history: PricePoint[];
  prediction: StockPredictionResult | null;
  timeframe: TimeFrame;
  chartType: ChartType;
  indicators: IndicatorSettings;
  selectedModel: ModelType;
  selectedHorizon: PredictionHorizon;
}

/**
 * Generates and downloads a clean, structured CSV file containing the active analytical
 * view: stock fundamentals metadata, full historical OHLCV data with technical indicator
 * calculations for the active timeframe, and predictive model projection points.
 */
export function exportAnalyticalViewToCSV(params: ExportAnalyticalViewParams): void {
  const { stock, history, prediction, timeframe, chartType, indicators, selectedModel, selectedHorizon } = params;

  const timestamp = new Date().toISOString();
  const dateOnly = timestamp.split('T')[0];

  const activeIndicatorsList: string[] = [];
  if (indicators.sma20) activeIndicatorsList.push('SMA20');
  if (indicators.sma50) activeIndicatorsList.push('SMA50');
  if (indicators.sma200) activeIndicatorsList.push('SMA200');
  if (indicators.ema12) activeIndicatorsList.push('EMA12');
  if (indicators.ema26) activeIndicatorsList.push('EMA26');
  if (indicators.rsi) activeIndicatorsList.push('RSI');
  if (indicators.macd) activeIndicatorsList.push('MACD');
  if (indicators.bollinger) activeIndicatorsList.push('Bollinger Bands');
  if (indicators.volume) activeIndicatorsList.push('Volume Profile');
  if (indicators.atr) activeIndicatorsList.push('ATR');

  const escapeCsv = (str: string | number | undefined | null) => {
    if (str === undefined || str === null) return '';
    const s = String(str);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines: string[] = [
    '# ============================================================================== =',
    '# NEXORA CAPITAL INTELLIGENCE - ACTIVE ANALYTICAL VIEW EXPORT',
    '# ============================================================================== =',
    `# Export Generated: ${timestamp}`,
    `# Ticker Symbol: ${stock.symbol}`,
    `# Company Name: ${stock.name}`,
    `# Exchange: ${stock.exchange}`,
    `# Sector: ${stock.sector || 'N/A'} | Industry: ${stock.industry || 'N/A'}`,
    `# Currency: ${stock.currency || 'USD'}`,
    `# Reference Price: ${stock.price.toFixed(2)} | Change: ${stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)} (${stock.changePercent.toFixed(2)}%)`,
    `# Day Range: ${stock.dayLow.toFixed(2)} - ${stock.dayHigh.toFixed(2)}`,
    `# 52-Week Range: ${stock.fiftyTwoWeekLow.toFixed(2)} - ${stock.fiftyTwoWeekHigh.toFixed(2)}`,
    `# Market Cap: ${stock.marketCap.toLocaleString()} | P/E Ratio: ${stock.peRatio.toFixed(2)} | Beta: ${stock.beta.toFixed(2)}`,
    `# Active Chart Timeframe: ${timeframe}`,
    `# Active Chart Type: ${chartType}`,
    `# Enabled Indicators: ${activeIndicatorsList.length > 0 ? activeIndicatorsList.join(', ') : 'None'}`,
    `# Active Prediction Model: ${selectedModel.toUpperCase()} (Horizon: ${selectedHorizon})`,
    prediction ? `# Model Target Price: ${prediction.targetPrice.toFixed(2)} (Return: ${prediction.expectedReturnPercent >= 0 ? '+' : ''}${prediction.expectedReturnPercent.toFixed(2)}%)` : '# Model Target Price: N/A',
    prediction ? `# Model Confidence: ${prediction.confidenceScore}% (${prediction.confidenceLevel}) | Regime: ${prediction.marketRegime}` : '# Model Confidence: N/A',
    '# ============================================================================== =',
    '',
    '# ------------------------------------------------------------------------------',
    `# 1. HISTORICAL OHLCV & TECHNICAL INDICATORS (${history.length} SESSIONS - TIMEFRAME: ${timeframe})`,
    '# ------------------------------------------------------------------------------',
    [
      'Date',
      'Open',
      'High',
      'Low',
      'Close',
      'Volume',
      'Change',
      'ChangePercent',
      'SMA20',
      'SMA50',
      'SMA200',
      'EMA12',
      'EMA26',
      'RSI14',
      'MACD',
      'MACD_Signal',
      'MACD_Hist',
      'BB_Upper',
      'BB_Middle',
      'BB_Lower',
      'ATR',
    ].join(','),
  ];

  history.forEach((point) => {
    lines.push(
      [
        escapeCsv(point.timestamp),
        point.open?.toFixed(2) ?? '',
        point.high?.toFixed(2) ?? '',
        point.low?.toFixed(2) ?? '',
        point.close?.toFixed(2) ?? '',
        point.volume ?? '',
        point.change !== undefined ? point.change.toFixed(2) : '',
        point.changePercent !== undefined ? point.changePercent.toFixed(2) : '',
        point.sma20 !== undefined ? point.sma20.toFixed(2) : '',
        point.sma50 !== undefined ? point.sma50.toFixed(2) : '',
        point.sma200 !== undefined ? point.sma200.toFixed(2) : '',
        point.ema12 !== undefined ? point.ema12.toFixed(2) : '',
        point.ema26 !== undefined ? point.ema26.toFixed(2) : '',
        point.rsi !== undefined ? point.rsi.toFixed(2) : '',
        point.macd !== undefined ? point.macd.toFixed(3) : '',
        point.macdSignal !== undefined ? point.macdSignal.toFixed(3) : '',
        point.macdHist !== undefined ? point.macdHist.toFixed(3) : '',
        point.bbUpper !== undefined ? point.bbUpper.toFixed(2) : '',
        point.bbMiddle !== undefined ? point.bbMiddle.toFixed(2) : '',
        point.bbLower !== undefined ? point.bbLower.toFixed(2) : '',
        point.atr !== undefined ? point.atr.toFixed(2) : '',
      ].join(',')
    );
  });

  if (prediction?.forecastPoints && prediction.forecastPoints.length > 0) {
    lines.push('');
    lines.push('# ------------------------------------------------------------------------------');
    lines.push(`# 2. MACHINE LEARNING FORECAST SCHEDULE (${prediction.modelName} - ${prediction.horizon})`);
    lines.push('# ------------------------------------------------------------------------------');
    lines.push(
      [
        'Forecast_Date',
        'Estimated_Price',
        'Lower_Band_80',
        'Upper_Band_80',
        'Lower_Band_95',
        'Upper_Band_95',
      ].join(',')
    );

    prediction.forecastPoints.forEach((pt) => {
      lines.push(
        [
          escapeCsv(pt.date),
          pt.estimatedPrice.toFixed(2),
          pt.lowerBand80.toFixed(2),
          pt.upperBand80.toFixed(2),
          pt.lowerBand95.toFixed(2),
          pt.upperBand95.toFixed(2),
        ].join(',')
      );
    });
  }

  if (prediction?.featureContributions && prediction.featureContributions.length > 0) {
    lines.push('');
    lines.push('# ------------------------------------------------------------------------------');
    lines.push('# 3. QUANTITATIVE FEATURE IMPORTANCE ATTRIBUTION');
    lines.push('# ------------------------------------------------------------------------------');
    lines.push(
      ['Feature_Name', 'Category', 'Importance_Score', 'Signal_Direction', 'Contribution', 'Description'].join(',')
    );

    prediction.featureContributions.forEach((feat) => {
      lines.push(
        [
          escapeCsv(feat.name),
          escapeCsv(feat.category),
          feat.importance,
          feat.signal,
          feat.contribution.toFixed(3),
          escapeCsv(feat.description),
        ].join(',')
      );
    });
  }

  const csvContent = lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${stock.symbol}_analytical_view_${timeframe}_${selectedModel}_${dateOnly}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads an institutional-grade PDF dossier covering the active
 * analytical view: market overview, fundamentals valuation matrix, active technical indicator
 * readings, predictive model thesis and target projections, and historical price table.
 */
export function exportAnalyticalViewToPDF(params: ExportAnalyticalViewParams): void {
  const { stock, history, prediction, timeframe, chartType, indicators, selectedModel, selectedHorizon } = params;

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
    doc.text(`NEXORA ACTIVE ANALYTICAL REPORT • ${stock.symbol} (${stock.name})`, margin + 3, y + 5.5);

    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    doc.setFont('helvetica', 'normal');
    doc.text(`${dateStr} | Timeframe: ${timeframe}`, pageWidth - margin - 3, y + 5.5, { align: 'right' });
    y += 12;
  };

  // -------------------------------------------------------------
  // Top Institutional Header Banner (Cover / Page 1)
  // -------------------------------------------------------------
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(margin, y, contentWidth, 38, 2, 2, 'F');

  // Blue Accent Bar
  doc.setFillColor(59, 130, 246); // blue-500
  doc.rect(margin, y, 3, 38, 'F');

  // Super-title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(96, 165, 250); // blue-400
  doc.text('NEXORA CAPITAL INTELLIGENCE • ACTIVE ANALYTICAL DOSSIER', margin + 7, y + 7);

  // Main Stock Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(`${stock.name} (${stock.symbol})`, margin + 7, y + 16);

  // Subtitle / Active View Configuration
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  const currencyStr = stock.currency || 'USD';
  const sectorStr = stock.sector ? `Sector: ${stock.sector}` : '';
  doc.text(
    `Active View: ${timeframe} | Chart: ${chartType.toUpperCase()} | Exchange: ${stock.exchange} | ${currencyStr} ${sectorStr ? `| ${sectorStr}` : ''}`,
    margin + 7,
    y + 22
  );

  // Reference Price
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Current Price', pageWidth - margin - 6, y + 10, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(`${currencyStr === 'INR' ? '₹' : '$'}${stock.price.toFixed(2)}`, pageWidth - margin - 6, y + 18, {
    align: 'right',
  });

  // Price Change Pill
  const isPos = stock.change >= 0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(isPos ? 52 : 248, isPos ? 211 : 113, isPos ? 153 : 113);
  doc.text(
    `${isPos ? '+' : ''}${stock.change.toFixed(2)} (${isPos ? '+' : ''}${stock.changePercent.toFixed(2)}%)`,
    pageWidth - margin - 6,
    y + 25,
    { align: 'right' }
  );

  // Generation Date Tag
  const fullDate = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${fullDate}`, margin + 7, y + 32);

  y += 44;

  // -------------------------------------------------------------
  // Section Header Helper
  // -------------------------------------------------------------
  const renderSectionHeader = (title: string, subtitle?: string, accentColor: [number, number, number] = [59, 130, 246]) => {
    ensureSpace(14);
    doc.setFillColor(...accentColor);
    doc.rect(margin, y, 2.5, 6.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), margin + 5, y + 5);

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(subtitle, pageWidth - margin, y + 5, { align: 'right' });
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, y + 8, pageWidth - margin, y + 8);
    y += 12;
  };

  // -------------------------------------------------------------
  // 1. Fundamentals Valuation Matrix & Technical Indicators Config
  // -------------------------------------------------------------
  renderSectionHeader('1. Active Valuation Matrix & Technical Settings', 'Market Snapshot', [59, 130, 246]);

  // Metric Boxes Grid (2 rows x 4 cols)
  const metrics = [
    { label: 'Market Capitalization', value: `$${(stock.marketCap / 1e9).toFixed(2)}B` },
    { label: 'P/E Ratio (TTM)', value: stock.peRatio > 0 ? stock.peRatio.toFixed(1) : 'N/A' },
    { label: '52-Week Range', value: `$${stock.fiftyTwoWeekLow.toFixed(1)} - $${stock.fiftyTwoWeekHigh.toFixed(1)}` },
    { label: 'Beta (Volatility)', value: stock.beta ? stock.beta.toFixed(2) : '1.00' },
    { label: 'Day Trading Range', value: `$${stock.dayLow.toFixed(2)} - $${stock.dayHigh.toFixed(2)}` },
    { label: 'Volume / Avg Vol', value: `${(stock.volume / 1e6).toFixed(1)}M / ${(stock.avgVolume / 1e6).toFixed(1)}M` },
    { label: 'Forward P/E', value: stock.forwardPE > 0 ? stock.forwardPE.toFixed(1) : 'N/A' },
    { label: 'Dividend Yield', value: stock.dividendYield > 0 ? `${(stock.dividendYield * 100).toFixed(2)}%` : '0.00%' },
  ];

  const colWidth = (contentWidth - 6) / 4;
  const boxHeight = 13;

  ensureSpace(32);
  metrics.forEach((m, idx) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    const boxX = margin + c * (colWidth + 2);
    const boxY = y + r * (boxHeight + 2);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(boxX, boxY, colWidth, boxHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(m.label.toUpperCase(), boxX + 3, boxY + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(m.value, boxX + 3, boxY + 10);
  });
  y += 2 * (boxHeight + 2) + 4;

  // Active Technical Indicator Pills Strip
  const activeIndNames: string[] = [];
  if (indicators.sma20) activeIndNames.push('SMA 20');
  if (indicators.sma50) activeIndNames.push('SMA 50');
  if (indicators.sma200) activeIndNames.push('SMA 200');
  if (indicators.ema12) activeIndNames.push('EMA 12');
  if (indicators.ema26) activeIndNames.push('EMA 26');
  if (indicators.rsi) activeIndNames.push('RSI (14)');
  if (indicators.macd) activeIndNames.push('MACD (12,26,9)');
  if (indicators.bollinger) activeIndNames.push('Bollinger Bands (20,2)');
  if (indicators.volume) activeIndNames.push('Volume Profile');
  if (indicators.atr) activeIndNames.push('ATR (14)');

  ensureSpace(12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('ENABLED TECHNICAL INDICATORS IN VIEW:', margin, y + 3.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  const indText = activeIndNames.length > 0 ? activeIndNames.join('  •  ') : 'None (Raw Price View)';
  doc.text(indText, margin + 64, y + 3.5);
  y += 10;

  // -------------------------------------------------------------
  // 2. Active AI Predictive Model Forecast
  // -------------------------------------------------------------
  if (prediction) {
    renderSectionHeader(
      `2. Active AI Forecast (${prediction.modelName} • ${prediction.horizon})`,
      `Regime: ${prediction.marketRegime}`,
      [14, 165, 233]
    );

    // Target Price Highlight Banner
    ensureSpace(24);
    doc.setFillColor(240, 249, 255); // sky-50
    doc.setDrawColor(186, 230, 253); // sky-200
    doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'FD');

    // Left Accent on box
    doc.setFillColor(14, 165, 233); // sky-500
    doc.rect(margin, y, 2.5, 20, 'F');

    // Direction Pill
    const isBull = prediction.estimatedDirection === 'BULLISH';
    const isBear = prediction.estimatedDirection === 'BEARISH';
    doc.setFillColor(isBull ? 220 : isBear ? 254 : 241, isBull ? 252 : isBear ? 226 : 245, isBull ? 231 : isBear ? 226 : 249);
    doc.roundedRect(margin + 6, y + 4.5, 26, 6, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(isBull ? 21 : isBear ? 185 : 71, isBull ? 128 : isBear ? 28 : 85, isBull ? 61 : isBear ? 28 : 105);
    doc.text(prediction.estimatedDirection, margin + 19, y + 8.8, { align: 'center' });

    // Target Price
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(`Target: $${prediction.targetPrice.toFixed(2)}`, margin + 36, y + 9.5);

    // Expected Return
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(prediction.expectedReturnPercent >= 0 ? 22 : 225, prediction.expectedReturnPercent >= 0 ? 163 : 29, prediction.expectedReturnPercent >= 0 ? 74 : 72);
    doc.text(
      `Exp. Return: ${prediction.expectedReturnPercent >= 0 ? '+' : ''}${prediction.expectedReturnPercent.toFixed(2)}%`,
      margin + 36,
      y + 15.5
    );

    // Confidence & Range on Right
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Model Confidence: ${prediction.confidenceScore}% (${prediction.confidenceLevel})`, pageWidth - margin - 6, y + 8, {
      align: 'right',
    });
    const minRange = prediction.targetPriceRange?.min ?? prediction.confidenceInterval?.lower80 ?? (prediction.targetPrice * 0.95);
    const maxRange = prediction.targetPriceRange?.max ?? prediction.confidenceInterval?.upper80 ?? (prediction.targetPrice * 1.05);
    doc.text(
      `Target Range: ₹${minRange.toFixed(2)} - ₹${maxRange.toFixed(2)}`,
      pageWidth - margin - 6,
      y + 14.5,
      { align: 'right' }
    );
    y += 24;

    // Model Thesis Explanation
    if (prediction.explanation) {
      ensureSpace(18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(prediction.explanation.headline, margin, y + 4);
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      const explLines = doc.splitTextToSize(prediction.explanation.summary, contentWidth);
      ensureSpace(explLines.length * 4.2 + 4);
      doc.text(explLines, margin, y + 4);
      y += explLines.length * 4.2 + 6;
    }

    // Key Drivers & Risks
    if (prediction.explanation?.bullishDrivers?.length || prediction.explanation?.bearishRisks?.length) {
      ensureSpace(24);
      const halfWidth = (contentWidth - 4) / 2;

      // Drivers Box
      doc.setFillColor(240, 253, 244); // emerald-50
      doc.setDrawColor(187, 247, 208);
      doc.roundedRect(margin, y, halfWidth, 20, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(21, 128, 61);
      doc.text('KEY BULLISH DRIVERS', margin + 3, y + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      const drivers = prediction.explanation.bullishDrivers || [];
      drivers.slice(0, 2).forEach((d, i) => {
        const dLine = doc.splitTextToSize(`• ${d}`, halfWidth - 6);
        doc.text(dLine, margin + 3, y + 9 + i * 5);
      });

      // Risks Box
      doc.setFillColor(254, 242, 242); // rose-50
      doc.setDrawColor(254, 202, 202);
      doc.roundedRect(margin + halfWidth + 4, y, halfWidth, 20, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(185, 28, 28);
      doc.text('KEY RISK FACTORS', margin + halfWidth + 7, y + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      const risks = prediction.explanation.bearishRisks || [];
      risks.slice(0, 2).forEach((r, i) => {
        const rLine = doc.splitTextToSize(`• ${r}`, halfWidth - 6);
        doc.text(rLine, margin + halfWidth + 7, y + 9 + i * 5);
      });

      y += 24;
    }
  }

  // -------------------------------------------------------------
  // 3. Technical Indicator Status & Diagnostics
  // -------------------------------------------------------------
  renderSectionHeader('3. Technical Indicator Status & Diagnostics', 'Computed from Active History', [168, 85, 247]);

  // Compute latest point's technical indicators
  const latest = history[history.length - 1];
  if (latest) {
    ensureSpace(20);
    const techCards = [
      {
        name: 'RSI (14)',
        val: latest.rsi ? latest.rsi.toFixed(1) : 'N/A',
        status: !latest.rsi ? 'N/A' : latest.rsi > 70 ? 'Overbought' : latest.rsi < 30 ? 'Oversold' : 'Neutral Zone',
        color: !latest.rsi ? [100, 116, 139] : latest.rsi > 70 ? [225, 29, 72] : latest.rsi < 30 ? [16, 185, 129] : [59, 130, 246],
      },
      {
        name: 'MACD (12, 26)',
        val: latest.macd ? `${latest.macd.toFixed(2)} / ${latest.macdSignal ? latest.macdSignal.toFixed(2) : ''}` : 'N/A',
        status: latest.macd && latest.macdSignal ? (latest.macd > latest.macdSignal ? 'Bullish Cross' : 'Bearish Cross') : 'N/A',
        color: latest.macd && latest.macdSignal && latest.macd > latest.macdSignal ? [16, 185, 129] : [225, 29, 72],
      },
      {
        name: 'Moving Averages',
        val: `SMA20: $${latest.sma20?.toFixed(1) || 'N/A'} | SMA50: $${latest.sma50?.toFixed(1) || 'N/A'}`,
        status: latest.sma20 && latest.close > latest.sma20 ? 'Above 20 SMA' : 'Below 20 SMA',
        color: latest.sma20 && latest.close > latest.sma20 ? [16, 185, 129] : [225, 29, 72],
      },
      {
        name: 'Bollinger Band Width',
        val: latest.bbUpper && latest.bbLower ? `$${latest.bbLower.toFixed(1)} - $${latest.bbUpper.toFixed(1)}` : 'N/A',
        status: latest.bbMiddle ? `Mid: $${latest.bbMiddle.toFixed(1)}` : 'N/A',
        color: [14, 165, 233],
      },
    ];

    const techCardW = (contentWidth - 6) / 4;
    techCards.forEach((tc, i) => {
      const bx = margin + i * (techCardW + 2);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(bx, y, techCardW, 14, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(tc.name.toUpperCase(), bx + 3, y + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(tc.val, bx + 3, y + 9);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(tc.color[0], tc.color[1], tc.color[2]);
      doc.text(tc.status, bx + 3, y + 13);
    });
    y += 18;
  }

  // -------------------------------------------------------------
  // 4. Historical Sessions Table (Latest 8 Sessions)
  // -------------------------------------------------------------
  renderSectionHeader('4. Recent Trading Sessions (Active Timeframe Sample)', `${history.length} Total Sessions`, [59, 130, 246]);

  const recentHistory = history.slice(-8).reverse();
  const colDateX = margin + 3;
  const colOpenX = margin + 30;
  const colHighX = margin + 55;
  const colLowX = margin + 80;
  const colCloseX = margin + 105;
  const colVolX = margin + 135;
  const colChgX = margin + 165;

  ensureSpace(12);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('DATE', colDateX, y + 4.5);
  doc.text('OPEN', colOpenX, y + 4.5);
  doc.text('HIGH', colHighX, y + 4.5);
  doc.text('LOW', colLowX, y + 4.5);
  doc.text('CLOSE', colCloseX, y + 4.5);
  doc.text('VOLUME', colVolX, y + 4.5);
  doc.text('CHANGE %', colChgX, y + 4.5);
  y += 7.5;

  recentHistory.forEach((pt, idx) => {
    ensureSpace(6.5);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 6, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(pt.timestamp, colDateX, y + 4.2);
    doc.text(`$${pt.open.toFixed(2)}`, colOpenX, y + 4.2);
    doc.text(`$${pt.high.toFixed(2)}`, colHighX, y + 4.2);
    doc.text(`$${pt.low.toFixed(2)}`, colLowX, y + 4.2);

    doc.setFont('helvetica', 'bold');
    doc.text(`$${pt.close.toFixed(2)}`, colCloseX, y + 4.2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(pt.volume ? `${(pt.volume / 1e6).toFixed(1)}M` : '-', colVolX, y + 4.2);

    const isPosChg = (pt.changePercent ?? 0) >= 0;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(isPosChg ? 22 : 225, isPosChg ? 163 : 29, isPosChg ? 74 : 72);
    doc.text(
      `${isPosChg ? '+' : ''}${(pt.changePercent ?? 0).toFixed(2)}%`,
      colChgX,
      y + 4.2
    );

    y += 6;
  });
  y += 6;

  // -------------------------------------------------------------
  // 5. Forecast Projection Schedule (if prediction exists)
  // -------------------------------------------------------------
  if (prediction?.forecastPoints && prediction.forecastPoints.length > 0) {
    renderSectionHeader('5. Machine Learning Projection Points Schedule', `${prediction.forecastPoints.length} Timesteps`, [14, 165, 233]);

    const samplePoints = prediction.forecastPoints.slice(0, 6);
    const colFPDate = margin + 3;
    const colFPEst = margin + 45;
    const colFP80 = margin + 85;
    const colFP95 = margin + 135;

    ensureSpace(12);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('FORECAST DATE', colFPDate, y + 4.5);
    doc.text('ESTIMATED TARGET', colFPEst, y + 4.5);
    doc.text('80% CONFIDENCE BAND', colFP80, y + 4.5);
    doc.text('95% CONFIDENCE BAND', colFP95, y + 4.5);
    y += 7.5;

    samplePoints.forEach((fpt, idx) => {
      ensureSpace(6.5);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 6, 'F');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text(fpt.date, colFPDate, y + 4.2);

      doc.setFont('helvetica', 'bold');
      doc.text(`$${fpt.estimatedPrice.toFixed(2)}`, colFPEst, y + 4.2);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`$${fpt.lowerBand80.toFixed(2)} - $${fpt.upperBand80.toFixed(2)}`, colFP80, y + 4.2);
      doc.text(`$${fpt.lowerBand95.toFixed(2)} - $${fpt.upperBand95.toFixed(2)}`, colFP95, y + 4.2);

      y += 6;
    });
    y += 8;
  }

  // -------------------------------------------------------------
  // Institutional Disclaimer Footnote
  // -------------------------------------------------------------
  ensureSpace(16);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  const disclaimer =
    'DISCLAIMER: Nexora Capital Intelligence quantitative reports and mathematical forecasts are produced strictly for educational, analytical, and informational evaluation. Algorithmic outputs, probabilistic confidence intervals, and machine learning models do not constitute fiduciary financial advice, investment recommendations, or an endorsement to buy or sell securities. Past performance and simulated projections are not indicative of future market returns.';
  const disLines = doc.splitTextToSize(disclaimer, contentWidth);
  doc.text(disLines, margin, y + 3);

  // Trigger browser download
  const dateOnly = new Date().toISOString().split('T')[0];
  doc.save(`${stock.symbol}_analytical_report_${timeframe}_${selectedModel}_${dateOnly}.pdf`);
}
