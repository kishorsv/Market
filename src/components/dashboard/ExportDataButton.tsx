import React, { useState, useRef, useEffect } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  FileText,
  Check,
  ChevronDown,
  X,
  Calendar,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  exportAnalyticalViewToCSV,
  exportAnalyticalViewToPDF,
} from '../../utils/exportAnalyticalView';

interface ExportDataButtonProps {
  className?: string;
  variant?: 'header' | 'toolbar';
}

export const ExportDataButton: React.FC<ExportDataButtonProps> = ({
  className = '',
  variant = 'header',
}) => {
  const {
    selectedStock,
    stockHistory,
    currentPrediction,
    timeframe,
    chartType,
    indicators,
    selectedModel,
    selectedHorizon,
    addNotification,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [exportingType, setExportingType] = useState<'csv' | 'pdf' | null>(null);
  const [exportSuccess, setExportSuccess] = useState<'csv' | 'pdf' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!selectedStock) return null;

  const handleExportCSV = () => {
    try {
      setExportingType('csv');
      exportAnalyticalViewToCSV({
        stock: selectedStock,
        history: stockHistory,
        prediction: currentPrediction,
        timeframe,
        chartType,
        indicators,
        selectedModel,
        selectedHorizon,
      });

      setExportSuccess('csv');
      addNotification(
        'success',
        'CSV Export Complete',
        `${selectedStock.symbol} active analytical view (${stockHistory.length} sessions, ${timeframe}) exported to CSV.`
      );

      setTimeout(() => {
        setExportSuccess(null);
        setExportingType(null);
        setIsOpen(false);
      }, 1200);
    } catch (err: any) {
      console.error('Failed to export CSV:', err);
      setExportingType(null);
      addNotification('error', 'Export Failed', err?.message || 'Could not export analytical view data to CSV.');
    }
  };

  const handleExportPDF = () => {
    try {
      setExportingType('pdf');
      exportAnalyticalViewToPDF({
        stock: selectedStock,
        history: stockHistory,
        prediction: currentPrediction,
        timeframe,
        chartType,
        indicators,
        selectedModel,
        selectedHorizon,
      });

      setExportSuccess('pdf');
      addNotification(
        'success',
        'PDF Report Generated',
        `${selectedStock.symbol} institutional quantitative dossier downloaded as PDF.`
      );

      setTimeout(() => {
        setExportSuccess(null);
        setExportingType(null);
        setIsOpen(false);
      }, 1400);
    } catch (err: any) {
      console.error('Failed to export PDF:', err);
      setExportingType(null);
      addNotification('error', 'Export Failed', err?.message || 'Could not compile analytical view PDF report.');
    }
  };

  // Count active indicators
  const activeIndicatorCount = Object.values(indicators).filter(Boolean).length;

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      {/* Export Data Trigger Button */}
      <button
        id="header-export-data-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`text-xs px-3 py-1 rounded-xl border transition-all font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 ${
          isOpen
            ? 'bg-blue-600 text-white border-blue-500 shadow-blue-500/20'
            : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border-neutral-700'
        }`}
        title="Export active analytical view as CSV data or institutional PDF report"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <FileDown className="w-3.5 h-3.5 text-blue-400" />
        <span>Export Data</span>
        <ChevronDown
          className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Modal */}
      {isOpen && (
        <div
          id="export-data-modal-menu"
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-neutral-900 border border-neutral-700/80 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150 text-left"
          style={{ backdropFilter: 'blur(16px)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <FileDown className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white leading-tight">Export Analytical View</h4>
                <p className="text-[11px] text-neutral-400">Download current workstation intelligence</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              title="Close export menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active View Context Metadata Box */}
          <div className="mt-3 p-2.5 rounded-xl bg-neutral-950/70 border border-neutral-800 text-[11px] text-neutral-300 space-y-1.5 font-mono">
            <div className="flex items-center justify-between text-neutral-400 font-sans text-[10px] uppercase font-bold tracking-wider">
              <span>Active Configuration</span>
              <span className="text-blue-400 font-mono font-normal">
                {selectedStock.symbol} • ₹{(selectedStock.price ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-neutral-800/80">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-neutral-500 flex-shrink-0" />
                <span className="truncate">
                  Range: <strong className="text-white font-sans">{timeframe}</strong> ({stockHistory.length} bars)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-neutral-500 flex-shrink-0" />
                <span className="truncate">
                  Model: <strong className="text-white font-sans">{selectedModel.toUpperCase()}</strong> ({selectedHorizon})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-neutral-500 flex-shrink-0" />
                <span className="truncate">
                  Chart: <strong className="text-white font-sans capitalize">{chartType}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-neutral-500 flex-shrink-0" />
                <span className="truncate">
                  Technicals: <strong className="text-white font-sans">{activeIndicatorCount} active</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Export Options */}
          <div className="mt-3 space-y-2.5">
            {/* Option 1: CSV Export */}
            <div className="p-3 rounded-xl bg-neutral-800/40 hover:bg-neutral-800/80 border border-neutral-700/60 hover:border-neutral-600 transition-all flex flex-col gap-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex-shrink-0 mt-0.5">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">CSV Data & Technicals</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-700 text-neutral-300 font-mono">
                      .csv
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                    Full OHLCV time series, active technical indicator values (SMA, EMA, RSI, MACD, BB, ATR), and forecast schedule.
                  </p>
                </div>
              </div>

              <button
                id="btn-download-analytical-csv"
                onClick={handleExportCSV}
                disabled={exportingType !== null}
                className={`w-full mt-1 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-98 ${
                  exportSuccess === 'csv'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30'
                }`}
              >
                {exportingType === 'csv' ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                    <span>Compiling CSV...</span>
                  </>
                ) : exportSuccess === 'csv' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>CSV Downloaded!</span>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Download CSV Spreadsheet</span>
                  </>
                )}
              </button>
            </div>

            {/* Option 2: PDF Dossier Export */}
            <div className="p-3 rounded-xl bg-neutral-800/40 hover:bg-neutral-800/80 border border-neutral-700/60 hover:border-neutral-600 transition-all flex flex-col gap-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex-shrink-0 mt-0.5">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">PDF Analytical Dossier</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-700 text-neutral-300 font-mono">
                      .pdf
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                    Institutional research report with valuation matrix, technical diagnostics, AI model thesis, and formatted session schedules.
                  </p>
                </div>
              </div>

              <button
                id="btn-download-analytical-pdf"
                onClick={handleExportPDF}
                disabled={exportingType !== null}
                className={`w-full mt-1 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-98 ${
                  exportSuccess === 'pdf'
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30'
                }`}
              >
                {exportingType === 'pdf' ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    <span>Compiling PDF Dossier...</span>
                  </>
                ) : exportSuccess === 'pdf' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>PDF Downloaded!</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download PDF Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
