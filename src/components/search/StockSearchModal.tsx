import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary } from '../../types/stock';
import { Search, TrendingUp, TrendingDown, X, Sparkles, Building2, Globe2 } from 'lucide-react';

export const StockSearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, setSelectedSymbol, setActivePage } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      loadStocks('');
    }
  }, [isSearchOpen]);

  const loadStocks = async (searchQuery: string) => {
    setIsLoading(true);
    try {
      const data = await api.searchStocks(searchQuery);
      setResults(data);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    loadStocks(val);
  };

  const handleSelectStock = (symbol: string) => {
    setSelectedSymbol(symbol);
    setIsSearchOpen(false);
    setActivePage('predictor');
  };

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-750 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Box */}
        <div className="p-4 border-b border-neutral-800 flex items-center gap-3 bg-neutral-950/60">
          <Search className="w-5 h-5 text-blue-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleSearchChange}
            placeholder="Search symbol, company name, or sector (e.g., NVDA, Apple, Semiconductor, Tech)..."
            className="w-full bg-transparent text-white placeholder-neutral-500 text-sm sm:text-base focus:outline-none"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                loadStocks('');
              }}
              className="p-1 text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs font-mono bg-neutral-800 text-neutral-400 rounded border border-neutral-700">
            ESC
          </kbd>
        </div>

        {/* Quick Trending Ticker Chips */}
        <div className="px-4 py-2.5 bg-neutral-950/40 border-b border-neutral-800/60 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-neutral-500 flex items-center gap-1 font-medium whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Popular:
          </span>
          {['NVDA', 'AAPL', 'MSFT', 'TSLA', 'AMZN', 'GOOGL', 'META', 'RELIANCE', 'TCS', 'INFY'].map((sym) => (
            <button
              key={sym}
              onClick={() => handleSelectStock(sym)}
              className="px-2.5 py-1 rounded-md bg-neutral-800/80 hover:bg-blue-600 hover:text-white text-neutral-300 font-mono transition-all"
            >
              {sym}
            </button>
          ))}
        </div>

        {/* Search Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-neutral-800/50">
          {isLoading ? (
            <div className="py-12 text-center text-neutral-500 flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span>Searching quantitative market database...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-neutral-400">
              <p>No securities found matching "{query}".</p>
              <p className="text-xs text-neutral-500 mt-1">Try symbols like NVDA, AAPL, MSFT, or RELIANCE.</p>
            </div>
          ) : (
            results.map((stock) => {
              const isPositive = stock.changePercent >= 0;
              const isBullish = stock.aiSignal.direction === 'BULLISH';
              return (
                <div
                  key={stock.symbol}
                  onClick={() => handleSelectStock(stock.symbol)}
                  className="p-3 rounded-xl hover:bg-neutral-800/70 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-800 flex items-center justify-center font-bold text-white text-sm group-hover:bg-blue-600/20 group-hover:text-blue-400 border border-neutral-700/60 transition-colors">
                      {stock.symbol.slice(0, 3)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white text-sm sm:text-base group-hover:text-blue-400 transition-colors">
                          {stock.symbol}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400 font-medium">
                          {stock.exchange}
                        </span>
                        <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                          <Globe2 className="w-3 h-3 text-neutral-400" />
                          {stock.country}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-400 flex items-center gap-2 mt-0.5">
                        <span className="truncate max-w-[200px] sm:max-w-[320px]">{stock.name}</span>
                        <span>•</span>
                        <span className="text-neutral-400 truncate max-w-[140px]">{stock.sector}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex items-center gap-4">
                    <div>
                      <div className="font-mono font-semibold text-white text-sm sm:text-base">
                        {stock.currency === 'INR' ? '₹' : '$'}
                        {(stock.price ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <div className={`text-xs font-mono flex items-center justify-end gap-1 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>{isPositive ? '+' : ''}{stock.changePercent}%</span>
                      </div>
                    </div>

                    {/* AI Signal Outlook pill */}
                    <div className="hidden sm:block">
                      <span className={`text-[11px] font-semibold px-2 py-1 rounded-md border ${
                        isBullish
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : stock.aiSignal.direction === 'BEARISH'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                      }`}>
                        AI: {stock.aiSignal.direction}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-neutral-950/80 border-t border-neutral-800 text-xs text-neutral-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span>Real-time walk-forward predictive engine attached</span>
          </div>
          <span className="font-mono text-[11px]">Click or Press Enter to open</span>
        </div>
      </div>
    </div>
  );
};
