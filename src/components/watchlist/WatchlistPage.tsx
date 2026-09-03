import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary } from '../../types/stock';
import {
  Bookmark,
  TrendingUp,
  TrendingDown,
  Trash2,
  ExternalLink,
  Download,
  Plus,
  Zap,
} from 'lucide-react';

export const WatchlistPage: React.FC = () => {
  const { watchlist, removeFromWatchlist, setSelectedSymbol, setActivePage, setIsSearchOpen } = useApp();
  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadWatchlistStocks();
  }, [watchlist]);

  const loadWatchlistStocks = async () => {
    if (watchlist.length === 0) {
      setStocks([]);
      return;
    }
    setIsLoading(true);
    try {
      const all = await api.searchStocks('');
      const filtered = all.filter((s) => watchlist.some((w) => w.symbol === s.symbol));
      setStocks(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (stocks.length === 0) return;
    const headers = ['Symbol', 'Name', 'Price', 'ChangePercent', 'Sector', 'AISignal'];
    const rows = stocks.map((s) => [
      s.symbol,
      `"${s.name}"`,
      s.price,
      s.changePercent,
      `"${s.sector}"`,
      s.aiSignal.direction,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nexora_watchlist_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Bookmark className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Monitored Watchlist</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Custom equity watchlists with real-time AI signal tracking ({stocks.length} assets).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Symbol</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={stocks.length === 0}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-200 text-xs font-semibold border border-neutral-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Watchlist Table */}
      {stocks.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center text-neutral-400 space-y-3">
          <Bookmark className="w-10 h-10 mx-auto text-neutral-600" />
          <h3 className="text-base font-bold text-white">Your Watchlist is Empty</h3>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto">
            Search for any stock or explore the market directory to bookmark assets and track predictive signals.
          </p>
          <button
            onClick={() => setIsSearchOpen(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 inline-block"
          >
            Search Securities
          </button>
        </div>
      ) : (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
                <tr>
                  <th className="p-3">Asset</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Change (24h)</th>
                  <th className="p-3">Sector</th>
                  <th className="p-3">Market Cap</th>
                  <th className="p-3">AI Signal Outlook</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 font-mono">
                {stocks.map((stock) => {
                  const isBull = stock.aiSignal.direction === 'BULLISH';
                  return (
                    <tr key={stock.symbol} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="p-3 font-sans">
                        <div className="font-bold text-white text-sm">{stock.symbol}</div>
                        <div className="text-[11px] text-neutral-400 truncate max-w-[180px]">{stock.name}</div>
                      </td>
                      <td className="p-3 text-white font-bold text-sm sm:text-base">${stock.price.toFixed(2)}</td>
                      <td
                        className={`p-3 font-bold ${
                          stock.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {stock.changePercent >= 0 ? '+' : ''}
                        {stock.changePercent}%
                      </td>
                      <td className="p-3 font-sans text-neutral-300">{stock.sector}</td>
                      <td className="p-3 text-neutral-300">${(stock.marketCap / 1e9).toFixed(1)}B</td>
                      <td className="p-3 font-sans">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 ${
                            isBull
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          <span>{stock.aiSignal.direction} ({stock.aiSignal.score}%)</span>
                        </span>
                      </td>
                      <td className="p-3 text-right font-sans">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setSelectedSymbol(stock.symbol);
                              setActivePage('predictor');
                            }}
                            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <span>Analyze</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => removeFromWatchlist(stock.symbol)}
                            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-500/20 hover:text-rose-400 text-neutral-400 transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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
