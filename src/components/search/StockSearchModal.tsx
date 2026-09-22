import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary } from '../../types/stock';
import { Search, TrendingUp, TrendingDown, X, Sparkles, Clock, Globe2, ArrowRight } from 'lucide-react';

export const StockSearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, setSelectedSymbol, setActivePage } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_recent_searches');
      return saved ? JSON.parse(saved) : ['NVDA', 'AAPL', 'MSFT', 'BTC'];
    } catch {
      return ['NVDA', 'AAPL', 'MSFT', 'BTC'];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      loadStocks('');
      setSelectedIndex(0);
    }
  }, [isSearchOpen]);

  const loadStocks = async (searchQuery: string) => {
    setIsLoading(true);
    try {
      const data = await api.searchStocks(searchQuery);
      setResults(data);
      setSelectedIndex(0);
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
    // Add to recents
    const updated = [symbol, ...recentSearches.filter((s) => s !== symbol)].slice(0, 6);
    setRecentSearches(updated);
    try {
      localStorage.setItem('nexora_recent_searches', JSON.stringify(updated));
    } catch {}

    setSelectedSymbol(symbol);
    setIsSearchOpen(false);
    setActivePage('predictor');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelectStock(results[selectedIndex].symbol);
      }
    } else if (e.key === 'Escape') {
      setIsSearchOpen(false);
    }
  };

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-[#11131b] border border-[#232738] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        {/* Search Input Box */}
        <div className="p-4 border-b border-[#232738] flex items-center gap-3 bg-[#151824]">
          <Search className="w-5 h-5 text-blue-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleSearchChange}
            onKeyDown={handleKeyDown}
            placeholder="Search symbol, company name, asset or sector (e.g. NVDA, Apple, Semiconductor, Tech)..."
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

        {/* Quick Trending & Recent Searches Chips */}
        <div className="px-4 py-2 bg-[#131622] border-b border-[#232738] flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-neutral-500 flex items-center gap-1 font-medium whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            Recent:
          </span>
          {recentSearches.map((sym) => (
            <button
              key={sym}
              onClick={() => handleSelectStock(sym)}
              className="px-2.5 py-0.5 rounded-lg bg-[#181c2b] hover:bg-blue-600 hover:text-white text-neutral-300 font-mono text-[11px] border border-[#262b3d] transition-all"
            >
              {sym}
            </button>
          ))}

          <span className="text-neutral-600 mx-1">|</span>

          <span className="text-neutral-500 flex items-center gap-1 font-medium whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Popular:
          </span>
          {['NVDA', 'AAPL', 'MSFT', 'BTC', 'TSLA'].map((sym) => (
            <button
              key={sym}
              onClick={() => handleSelectStock(sym)}
              className="px-2.5 py-0.5 rounded-lg bg-[#181c2b] hover:bg-blue-600 hover:text-white text-neutral-300 font-mono text-[11px] border border-[#262b3d] transition-all"
            >
              {sym}
            </button>
          ))}
        </div>

        {/* Search Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-[#1d2130]">
          {isLoading ? (
            <div className="py-12 text-center text-neutral-500 flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-mono">Searching quantitative market directory...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-neutral-400">
              <p className="text-sm font-semibold">No securities found matching "{query}".</p>
              <p className="text-xs text-neutral-500 mt-1">Try symbols like NVDA, AAPL, MSFT, BTC, or TSLA.</p>
            </div>
          ) : (
            results.map((stock, idx) => {
              const isPositive = stock.changePercent >= 0;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={stock.symbol}
                  onClick={() => handleSelectStock(stock.symbol)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between group ${
                    isSelected ? 'bg-[#1a1f30] border border-blue-500/40' : 'hover:bg-[#151926]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-800 flex items-center justify-center font-bold text-white text-sm group-hover:bg-blue-600/20 group-hover:text-blue-400 border border-neutral-700 transition-colors font-mono">
                      {stock.symbol.slice(0, 3)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white text-sm group-hover:text-blue-400 transition-colors">
                          {stock.symbol}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400 font-medium font-mono">
                          {stock.exchange}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold">
                          {stock.sector}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-400 flex items-center gap-2 mt-0.5">
                        <span className="truncate max-w-[220px] sm:max-w-[320px]">{stock.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex items-center gap-4 font-tabular">
                    <div>
                      <div className="font-mono font-semibold text-white text-sm">
                        ${(stock.price ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className={`text-xs font-mono font-bold flex items-center justify-end gap-0.5 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>{isPositive ? '+' : ''}{stock.changePercent}%</span>
                      </div>
                    </div>

                    <ArrowRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-blue-400 translate-x-1' : 'text-neutral-600'}`} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#131622] border-t border-[#232738] text-[11px] text-neutral-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Connected to real-time market data feed</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-neutral-500">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
        </div>
      </div>
    </div>
  );
};
