import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { AIReport } from '../../types/stock';
import { exportReportToPdf } from '../../utils/exportReportPdf';
import {
  FileText,
  Download,
  Printer,
  Sparkles,
  ShieldAlert,
  Brain,
  Layers,
  Cpu,
  Target,
  CheckCircle,
  Loader2,
} from 'lucide-react';

export const AIReportGenerator: React.FC = () => {
  const { selectedStock, selectedModel, selectedHorizon, addNotification } = useApp();
  const [report, setReport] = useState<AIReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (selectedStock) {
      loadReport();
    }
  }, [selectedStock?.symbol, selectedModel, selectedHorizon]);

  const loadReport = async () => {
    if (!selectedStock) return;
    setIsGenerating(true);
    try {
      const rep = await api.generateReport(selectedStock.symbol, selectedModel, selectedHorizon);
      setReport(rep);
    } catch (err) {
      console.error(err);
      addNotification('error', 'Report Error', 'Failed to compile AI research report.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportPdf = () => {
    if (!report) {
      addNotification('warning', 'No Report', 'Please wait for the report to generate before exporting.');
      return;
    }
    setIsExporting(true);
    try {
      exportReportToPdf(report, selectedStock);
      addNotification(
        'success',
        'Report Exported',
        `Downloaded institutional PDF dossier for ${report.symbol}.`
      );
    } catch (err) {
      console.error('Error generating PDF report:', err);
      addNotification('error', 'Export Failed', 'Unable to create PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!selectedStock) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header Bar */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">AI Quantitative Research Dossier</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Institutional-grade automated research report for{' '}
              <span className="text-blue-400 font-mono font-bold">{selectedStock.symbol}</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Export Report PDF Button */}
          <button
            id="btn-export-report"
            onClick={handleExportPdf}
            disabled={!report || isGenerating || isExporting}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-md shadow-emerald-950/40 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            title="Download current AI analysis as a PDF document"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Export Report</span>
              </>
            )}
          </button>

          <button
            id="btn-regenerate-report"
            onClick={loadReport}
            disabled={isGenerating}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Synthesizing...' : 'Regenerate'}</span>
          </button>

          <button
            id="btn-print-report"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-white text-xs font-semibold border border-neutral-700 flex items-center gap-2 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Card */}
      {report && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl space-y-8 print:bg-white print:text-black print:p-0 print:border-none print:shadow-none">
          {/* Header of Report */}
          <div className="border-b border-neutral-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono">
                  NEXORA QUANTITATIVE DOSSIER
                </span>
                <span className="text-xs text-neutral-400">
                  {new Date(report.generatedAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-3xl font-black text-white mt-2 font-mono">
                {report.stockName} ({report.symbol})
              </h2>
              <p className="text-xs text-neutral-400">
                Primary Trading Currency: {selectedStock.currency} | Target Horizon: {report.recommendationHorizon}
              </p>
            </div>

            <div className="flex flex-col sm:items-end font-mono">
              <span className="text-xs text-neutral-400 block">Current Reference Price</span>
              <span className="text-3xl font-black text-white">${report.currentPrice.toFixed(2)}</span>
              <button
                id="btn-export-report-inline"
                onClick={handleExportPdf}
                disabled={isExporting}
                className="mt-2 text-xs font-sans font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors print:hidden cursor-pointer"
                title="Download this dossier as a PDF"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF Dossier</span>
              </button>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
              <Brain className="w-4 h-4" />
              1. Executive Investment Summary
            </h3>
            <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800/80 text-xs sm:text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
              {report.executiveSummary}
            </div>
          </div>

          {/* Technical Diagnostics */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Target className="w-4 h-4" />
              2. Key Technical Setup & Support/Resistance
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {report.technicalHighlights.map((th, i) => (
                <div
                  key={i}
                  className="p-3 bg-neutral-950 rounded-xl border border-neutral-800/80 text-xs text-neutral-300 flex items-start gap-2.5"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{th}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Machine Learning Model Ensembles Breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4" />
              3. Machine Learning Ensemble Projections
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800 font-sans">
                  <tr>
                    <th className="p-3">Model Architecture</th>
                    <th className="p-3">Estimated Signal</th>
                    <th className="p-3">Target Price</th>
                    <th className="p-3">Directional Acc.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 font-mono">
                  {report.mlModelSignals.map((sig, idx) => (
                    <tr key={idx} className="hover:bg-neutral-800/40">
                      <td className="p-3 font-sans font-semibold text-white">{sig.model}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sig.signal === 'BULLISH'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {sig.signal}
                        </span>
                      </td>
                      <td className="p-3 text-white font-bold">${sig.targetPrice.toFixed(2)}</td>
                      <td className="p-3 text-emerald-400">{sig.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Risk Factors */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              4. Quantitative & Macroeconomic Risk Factors
            </h3>
            <ul className="space-y-2 text-xs text-neutral-300">
              {report.riskFactors.map((rf, i) => (
                <li key={i} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800/80 flex items-start gap-2">
                  <span className="text-rose-400 font-bold">•</span>
                  <span>{rf}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Disclaimer Footer of Dossier */}
          <div className="pt-6 border-t border-neutral-800 text-[11px] text-neutral-400 leading-relaxed">
            <p className="font-semibold text-neutral-300">Compliance & Methodology Notice:</p>
            <p className="mt-1">{report.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
};
