import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary, PricePoint } from '../../types/stock';
import { TrendingUp, Layers, Check, X, Plus, Sparkles, BarChart2 } from 'lucide-react';

export const StockComparison: React.FC = () => {
  const { setSelectedSymbol, setActivePage } = useApp();
  const [selectedTickers, setSelectedTickers] = useState<string[]>(['NVDA', 'AAPL', 'MSFT']);
  const [availableStocks, setAvailableStocks] = useState<StockSummary[]>([]);
  const [comparisonData, setComparisonData] = useState<{
    stocks: StockSummary[];
    historyData: { symbol: string; history: PricePoint[] }[];
    correlationMatrix: Record<string, Record<string, number>>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadAllStocks();
  }, []);

  useEffect(() => {
    if (selectedTickers.length > 0) {
      loadComparison();
    }
  }, [selectedTickers]);

  const loadAllStocks = async () => {
    try {
      const stocks = await api.searchStocks('');
      setAvailableStocks(stocks);
    } catch (err) {
      console.error(err);
    }
  };

  const loadComparison = async () => {
    setIsLoading(true);
    try {
      const data = await api.compareStocks(selectedTickers);
      setComparisonData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTicker = (sym: string) => {
    if (selectedTickers.includes(sym)) {
      if (selectedTickers.length > 1) {
        setSelectedTickers(selectedTickers.filter((s) => s !== sym));
      }
    } else {
      if (selectedTickers.length < 5) {
        setSelectedTickers([...selectedTickers, sym]);
      }
    }
  };

  const colorPalette = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Multi-Stock Comparison & Correlation Heatmap</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Analyze relative historical percentage performance, cross-asset correlations, and AI predictive skew.
            </p>
          </div>
        </div>

        {/* Ticker Selector Chips */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs text-neutral-400 font-semibold mr-1">Select Tickers (Max 5):</span>
          {availableStocks.map((s) => {
            const isSelected = selectedTickers.includes(s.symbol);
            return (
              <button
                key={s.symbol}
                onClick={() => toggleTicker(s.symbol)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                }`}
              >
                <span>{s.symbol}</span>
                {isSelected && <Check className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Normalized Return Chart */}
      {comparisonData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Relative Performance Chart (2 cols) */}
          <div className="lg:col-span-2 bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Normalized Relative Return (% Change)
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                {comparisonData.historyData.map((item, idx) => (
                  <div key={item.symbol} className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: colorPalette[idx % colorPalette.length] }}
                    ></span>
                    <span className="font-bold text-white">{item.symbol}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* SVG Relative Return Chart */}
            <div className="w-full bg-neutral-950 p-4 rounded-xl border border-neutral-800/80">
              <svg viewBox="0 0 700 220" className="w-full h-56 block" preserveAspectRatio="none">
                {(() => {
                  const data = comparisonData.historyData;
                  if (!data || data.length === 0) return null;

                  // Normalize each stock series to start at 0%
                  const normalizedSeries = data.map((d) => {
                    const firstClose = d.history[0]?.close || 1;
                    return {
                      symbol: d.symbol,
                      points: d.history.map((h) => ((h.close - firstClose) / firstClose) * 100),
                    };
                  });

                  const allPercent = normalizedSeries.flatMap((s) => s.points);
                  const minPct = Math.min(...allPercent, -10);
                  const maxPct = Math.max(...allPercent, 20);

                  const getX = (i: number, len: number) => (i / (len - 1)) * 640 + 30;
                  const getY = (pct: number) => 200 - ((pct - minPct) / (maxPct - minPct || 1)) * 180;

                  return (
                    <g>
                      {/* Zero baseline */}
                      <line
                        x1="30"
                        y1={getY(0)}
                        x2="670"
                        y2={getY(0)}
                        stroke="#404040"
                        strokeDasharray="4 4"
                        strokeWidth="1.5"
                      />
                      <text x="675" y={getY(0) + 3} fill="#a3a3a3" fontSize="9" fontFamily="monospace">
                        0%
                      </text>

                      {/* Series Lines */}
                      {normalizedSeries.map((s, sIdx) => {
                        const pathStr = s.points
                          .map(
                            (pct, pIdx) =>
                              `${pIdx === 0 ? 'M' : 'L'} ${getX(pIdx, s.points.length).toFixed(1)} ${getY(
                                pct
                              ).toFixed(1)}`
                          )
                          .join(' ');

                        return (
                          <path
                            key={s.symbol}
                            d={pathStr}
                            fill="none"
                            stroke={colorPalette[sIdx % colorPalette.length]}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Correlation Matrix Heatmap (1 col) */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Correlation Matrix Heatmap
            </h2>
            <p className="text-xs text-neutral-400">
              Pearson correlation coefficients based on 100-day rolling returns.
            </p>

            <div className="overflow-x-auto pt-2">
              <table className="w-full text-center text-xs font-mono">
                <thead>
                  <tr>
                    <th className="p-2 text-neutral-500"></th>
                    {selectedTickers.map((t) => (
                      <th key={t} className="p-2 text-white font-bold">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedTickers.map((rowSym) => (
                    <tr key={rowSym}>
                      <td className="p-2 font-bold text-white text-left">{rowSym}</td>
                      {selectedTickers.map((colSym) => {
                        const corr = comparisonData.correlationMatrix?.[rowSym]?.[colSym] ?? 1.0;
                        const isHigh = corr > 0.7;
                        const isModerate = corr > 0.3 && corr <= 0.7;

                        return (
                          <td key={colSym} className="p-2">
                            <div
                              className={`p-2 rounded-lg font-bold ${
                                corr === 1.0
                                  ? 'bg-blue-600/40 text-white'
                                  : isHigh
                                  ? 'bg-emerald-500/30 text-emerald-300'
                                  : isModerate
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-neutral-800 text-neutral-400'
                              }`}
                            >
                              {corr.toFixed(2)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Fundamentals Comparison Table */}
      {comparisonData && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Comparative Fundamentals & AI Outlook
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800 font-sans">
                <tr>
                  <th className="p-3">Asset</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">24h Change</th>
                  <th className="p-3">Market Cap</th>
                  <th className="p-3">P/E Ratio</th>
                  <th className="p-3">Beta</th>
                  <th className="p-3">AI Signal</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 font-mono">
                {comparisonData.stocks.map((stock) => {
                  const isBull = stock.aiSignal.direction === 'BULLISH';
                  return (
                    <tr key={stock.symbol} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="p-3 font-sans">
                        <div className="font-bold text-white">{stock.symbol}</div>
                        <div className="text-[11px] text-neutral-400 truncate max-w-[150px]">{stock.name}</div>
                      </td>
                      <td className="p-3 text-white font-bold">${(stock.price ?? 0).toFixed(2)}</td>
                      <td className={`p-3 font-bold ${(stock.changePercent ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {(stock.changePercent ?? 0) >= 0 ? '+' : ''}{stock.changePercent ?? 0}%
                      </td>
                      <td className="p-3 text-neutral-300">${((stock.marketCap ?? 0) / 1e9).toFixed(1)}B</td>
                      <td className="p-3 text-neutral-300">{(stock.peRatio ?? 0).toFixed(1)}</td>
                      <td className="p-3 text-neutral-300">{(stock.beta ?? 0).toFixed(2)}</td>
                      <td className="p-3 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isBull
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {stock.aiSignal.direction}
                        </span>
                      </td>
                      <td className="p-3 font-sans">
                        <button
                          onClick={() => {
                            setSelectedSymbol(stock.symbol);
                            setActivePage('predictor');
                          }}
                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                        >
                          Analyze
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
