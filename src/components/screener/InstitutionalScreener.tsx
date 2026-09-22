import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Filter,
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Bookmark,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CheckCircle,
  BarChart2,
  RefreshCw,
} from 'lucide-react';
import { NormalizedQuote } from '../../../lib/market-data/types';
import { useApp } from '../../context/AppContext';

export const InstitutionalScreener: React.FC = () => {
  const { openTradeModal, setSelectedStock } = useApp();
  const [quotes, setQuotes] = useState<NormalizedQuote[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [selectedAssetClass, setSelectedAssetClass] = useState<string>('ALL');
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(100000);
  const [minRsi, setMinRsi] = useState<number>(0);
  const [maxRsi, setMaxRsi] = useState<number>(100);
  const [sortField, setSortField] = useState<keyof NormalizedQuote>('changePercent');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [savedScreens, setSavedScreens] = useState<string[]>(['High Momentum (>1%)', 'Low PE Large Caps', 'Oversold RSI < 40']);
  const [activeScreen, setActiveScreen] = useState<string>('ALL');

  const fetchScreenerData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/quotes?symbols=NIFTY 50,BANK NIFTY,SENSEX,RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,SBIN,BHARTIARTL,TATAMOTORS,LT,ITC');
      if (res.ok) {
        const data = await res.json();
        setQuotes(data);
      }
    } catch (err) {
      console.error('Failed to load screener data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScreenerData();
  }, []);

  const handleApplyPreset = (preset: string) => {
    setActiveScreen(preset);
    if (preset === 'High Momentum (>1%)') {
      setSelectedSector('ALL');
      setSelectedAssetClass('ALL');
      setMinPrice(0);
      setMaxPrice(100000);
    } else if (preset === 'Low PE Large Caps') {
      setSelectedAssetClass('EQUITY');
    }
  };

  // Filter & Sort
  const filteredQuotes = quotes.filter((q) => {
    const matchesSearch =
      q.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesAsset = selectedAssetClass === 'ALL' || q.assetClass === selectedAssetClass;
    const matchesPrice = q.price >= minPrice && q.price <= maxPrice;

    if (activeScreen === 'High Momentum (>1%)') {
      return matchesSearch && matchesAsset && matchesPrice && q.changePercent >= 1.0;
    }
    if (activeScreen === 'Low PE Large Caps') {
      return matchesSearch && matchesAsset && matchesPrice && q.peRatio && q.peRatio < 25;
    }

    return matchesSearch && matchesAsset && matchesPrice;
  }).sort((a, b) => {
    const valA = (a[sortField] as any) || 0;
    const valB = (b[sortField] as any) || 0;
    if (sortDirection === 'asc') return valA > valB ? 1 : -1;
    return valA < valB ? 1 : -1;
  });

  const toggleSort = (field: keyof NormalizedQuote) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  return (
    <div className="space-y-6 pb-12" id="institutional-screener">
      {/* Top Header */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-6 backdrop-blur-md shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                MULTI-ASSET ENGINE
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                LIVE METRICS
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-2">Institutional Market Screener</h1>
            <p className="text-sm text-neutral-400 mt-1">
              Filter Indian and global equities, indices, and derivatives by price action, valuation ratios, volume thresholds, and technical indicators.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="refresh-screener-btn"
              onClick={fetchScreenerData}
              disabled={loading}
              className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              Refresh Screener
            </button>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-neutral-800">
          <span className="text-xs text-neutral-400 flex items-center gap-1">
            <Bookmark className="w-3.5 h-3.5 text-blue-400" /> Presets:
          </span>
          <button
            onClick={() => handleApplyPreset('ALL')}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
              activeScreen === 'ALL'
                ? 'bg-blue-600 text-white'
                : 'bg-neutral-800 text-neutral-400 hover:text-white'
            }`}
          >
            All Instruments
          </button>
          {savedScreens.map((preset) => (
            <button
              key={preset}
              onClick={() => handleApplyPreset(preset)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                activeScreen === preset
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-white'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 backdrop-blur-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-xs text-neutral-400 block mb-1 font-medium">Search Instrument</label>
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
            <input
              id="screener-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Symbol or company name..."
              className="w-full pl-9 pr-3 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-neutral-400 block mb-1 font-medium">Asset Class</label>
          <select
            id="screener-asset-filter"
            value={selectedAssetClass}
            onChange={(e) => setSelectedAssetClass(e.target.value)}
            className="w-full py-1.5 px-3 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Asset Classes</option>
            <option value="INDEX">Indices (NIFTY, BANK NIFTY, SENSEX)</option>
            <option value="EQUITY">Equities (NSE/BSE)</option>
          </select>
        </div>

        <div>
          <label className="text-xs text-neutral-400 block mb-1 font-medium">Price Range (₹)</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(Number(e.target.value))}
              placeholder="Min"
              className="w-1/2 px-2 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white font-mono"
            />
            <span className="text-neutral-500">-</span>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              placeholder="Max"
              className="w-1/2 px-2 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white font-mono"
            />
          </div>
        </div>

        <div className="flex items-end">
          <div className="text-xs text-neutral-400 font-mono w-full text-right pb-2">
            Showing <strong className="text-white">{filteredQuotes.length}</strong> matching instruments
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse" id="screener-table">
            <thead>
              <tr className="bg-neutral-950 text-neutral-400 border-b border-neutral-800 font-mono">
                <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => toggleSort('symbol')}>
                  <div className="flex items-center gap-1">INSTRUMENT <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-3 px-4 text-right cursor-pointer hover:text-white" onClick={() => toggleSort('price')}>
                  <div className="flex items-center justify-end gap-1">LTP (₹) <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-3 px-4 text-right cursor-pointer hover:text-white" onClick={() => toggleSort('changePercent')}>
                  <div className="flex items-center justify-end gap-1">CHANGE % <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-3 px-4 text-right cursor-pointer hover:text-white" onClick={() => toggleSort('volume')}>
                  <div className="flex items-center justify-end gap-1">VOLUME <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-3 px-4 text-right cursor-pointer hover:text-white" onClick={() => toggleSort('peRatio')}>
                  <div className="flex items-center justify-end gap-1">P/E <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-3 px-4 text-right">52W RANGE</th>
                <th className="py-3 px-4 text-center">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 font-mono text-[12px]">
              {filteredQuotes.map((q) => {
                const isPositive = q.changePercent >= 0;
                return (
                  <tr key={q.symbol} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white text-sm cursor-pointer hover:text-blue-400"
                           onClick={() => setSelectedStock(q.symbol)}>
                        {q.symbol}
                      </div>
                      <div className="text-[11px] text-neutral-400 font-sans">{q.name} · {q.exchange}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-white text-sm">
                      ₹{q.price.toLocaleString('en-IN')}
                    </td>
                    <td className={`py-3 px-4 text-right font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isPositive ? `+${q.changePercent}%` : `${q.changePercent}%`}
                    </td>
                    <td className="py-3 px-4 text-right text-neutral-300">
                      {(q.volume / 100000).toFixed(2)}L
                    </td>
                    <td className="py-3 px-4 text-right text-neutral-300">
                      {q.peRatio ? q.peRatio.toFixed(1) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right text-neutral-400 text-[11px]">
                      {q.fiftyTwoWeekLow && q.fiftyTwoWeekHigh ? (
                        <span>₹{q.fiftyTwoWeekLow} - ₹{q.fiftyTwoWeekHigh}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        id={`screener-trade-btn-${q.symbol}`}
                        onClick={() => openTradeModal(q.symbol, q.price)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold text-xs transition-colors shadow"
                      >
                        Trade
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
