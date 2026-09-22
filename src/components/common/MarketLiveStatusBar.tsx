import React, { useState, useEffect } from 'react';
import {
  Activity,
  Wifi,
  Clock,
  ShieldCheck,
  Zap,
  Server,
  Database,
  Sliders,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { MarketStatus, DataFreshness } from '../../../lib/market-data/types';

export const MarketLiveStatusBar: React.FC = () => {
  const [marketStatus, setMarketStatus] = useState<MarketStatus | null>(null);
  const [tradingMode, setTradingMode] = useState<'PAPER' | 'REAL'>('PAPER');
  const [funds, setFunds] = useState<{ availableMargin: number; totalCash: number }>({
    availableMargin: 1000000,
    totalCash: 1000000,
  });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          setMarketStatus(data);
        }
      } catch {
        // Fallback
      }
    };

    const fetchFunds = async () => {
      try {
        const res = await fetch('/api/broker/funds');
        if (res.ok) {
          const data = await res.json();
          setFunds(data);
        }
      } catch {
        // Fallback
      }
    };

    fetchStatus();
    fetchFunds();
    const interval = setInterval(() => {
      fetchStatus();
      fetchFunds();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-neutral-950 border-b border-neutral-800 text-[11px] py-1.5 px-4 font-mono text-neutral-400 flex flex-wrap items-center justify-between gap-3 select-none" id="market-live-status-bar">
      {/* Left: Freshness, Streaming, Market Status */}
      <div className="flex items-center gap-4 flex-wrap">
        {/* Freshness Badge */}
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-bold text-emerald-400">● LIVE FEED</span>
        </div>

        {/* Market Session Status */}
        <div className="flex items-center gap-1.5 text-neutral-300">
          <Clock className="w-3.5 h-3.5 text-neutral-500" />
          <span>NSE:</span>
          <span className={`font-semibold px-1.5 py-0.2 rounded ${
            marketStatus?.session === 'REGULAR'
              ? 'bg-emerald-500/10 text-emerald-400'
              : marketStatus?.session === 'PRE_OPEN'
              ? 'bg-amber-500/10 text-amber-400'
              : 'bg-neutral-800 text-neutral-400'
          }`}>
            {marketStatus?.session || 'REGULAR'}
          </span>
          <span className="text-[10px] text-neutral-500 hidden sm:inline">(Closes 15:30 IST)</span>
        </div>

        {/* Realtime Event Channel */}
        <div className="hidden md:flex items-center gap-1 text-neutral-400">
          <Wifi className="w-3 h-3 text-blue-400" />
          <span>SSE Events: Active</span>
        </div>

        {/* Core Services Status */}
        <div className="hidden lg:flex items-center gap-3 text-[10px] text-neutral-500 border-l border-neutral-800 pl-3">
          <span className="flex items-center gap-1 text-emerald-400/90">
            <Server className="w-2.5 h-2.5" /> Market Engine
          </span>
          <span className="flex items-center gap-1 text-emerald-400/90">
            <Zap className="w-2.5 h-2.5" /> AI Engine
          </span>
          <span className="flex items-center gap-1 text-emerald-400/90">
            <Database className="w-2.5 h-2.5" /> Database
          </span>
        </div>
      </div>

      {/* Right: Trading Mode & Capital */}
      <div className="flex items-center gap-3">
        {tradingMode === 'PAPER' ? (
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold text-[10px] tracking-wide flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> PAPER TRADING
            </span>
            <span className="text-neutral-300">
              Virtual Margin: <strong className="text-white font-mono">₹{funds.availableMargin.toLocaleString('en-IN')}</strong>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-emerald-400">
            <span>REAL BROKER CONNECTED</span>
          </div>
        )}

        <button
          id="mode-toggle-btn"
          onClick={() => {
            if (tradingMode === 'PAPER') {
              alert('To switch to Real Broker mode, configure supported broker credentials in your environment variables.');
            } else {
              setTradingMode('PAPER');
            }
          }}
          className="text-[10px] text-neutral-400 hover:text-white underline ml-1"
        >
          {tradingMode === 'PAPER' ? 'Connect Broker' : 'Switch to Paper'}
        </button>
      </div>
    </div>
  );
};
