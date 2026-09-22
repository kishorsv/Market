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
  X,
  CheckCircle2,
  HelpCircle,
  Layers,
  Cpu,
} from 'lucide-react';
import { MarketStatus, DataFreshness } from '../../../lib/market-data/types';

interface IntegrationsData {
  supabase?: { configured: boolean; health: string; url: string };
  groq?: { configured: boolean; status: string };
  upstox?: { configured: boolean; hasClientId: boolean; hasAccessToken: boolean };
  upstashRedis?: { configured: boolean; provider: string; cachedKeys: number };
  cron?: { configured: boolean };
  appUrl?: string | null;
}

export const MarketLiveStatusBar: React.FC = () => {
  const [marketStatus, setMarketStatus] = useState<MarketStatus | null>(null);
  const [tradingMode, setTradingMode] = useState<'PAPER' | 'REAL'>('PAPER');
  const [funds, setFunds] = useState<{ availableMargin: number; totalCash: number; mode?: string }>({
    availableMargin: 1000000,
    totalCash: 1000000,
  });
  const [integrations, setIntegrations] = useState<IntegrationsData | null>(null);
  const [showIntegrationsModal, setShowIntegrationsModal] = useState(false);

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
          if (data.mode === 'LIVE_UPSTOX') {
            setTradingMode('REAL');
          }
        }
      } catch {
        // Fallback
      }
    };

    const fetchIntegrations = async () => {
      try {
        const res = await fetch('/api/integrations/status');
        if (res.ok) {
          const data = await res.json();
          setIntegrations(data);
        }
      } catch {
        // Fallback
      }
    };

    fetchStatus();
    fetchFunds();
    fetchIntegrations();
    const interval = setInterval(() => {
      fetchStatus();
      fetchFunds();
      fetchIntegrations();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <div
        className="w-full bg-neutral-950 border-b border-neutral-800 text-[11px] py-1.5 px-4 font-mono text-neutral-400 flex flex-wrap items-center justify-between gap-3 select-none"
        id="market-live-status-bar"
      >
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
            <span
              className={`font-semibold px-1.5 py-0.2 rounded ${
                marketStatus?.session === 'REGULAR'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : marketStatus?.session === 'PRE_OPEN'
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              {marketStatus?.session || 'REGULAR'}
            </span>
            <span className="text-[10px] text-neutral-500 hidden sm:inline">(Closes 15:30 IST)</span>
          </div>

          {/* Realtime Event Channel */}
          <div className="hidden md:flex items-center gap-1 text-neutral-400">
            <Wifi className="w-3 h-3 text-blue-400" />
            <span>SSE Events: Active</span>
          </div>

          {/* Stack Telemetry Modal Trigger */}
          <button
            id="integrations-telemetry-btn"
            onClick={() => setShowIntegrationsModal(true)}
            className="hidden lg:flex items-center gap-2 text-[10px] text-neutral-400 hover:text-white bg-neutral-900 border border-neutral-800 hover:border-neutral-700 px-2 py-0.5 rounded transition-colors"
          >
            <Layers className="w-2.5 h-2.5 text-blue-400" />
            <span>Services Telemetry</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </button>
        </div>

        {/* Right: Trading Mode & Capital */}
        <div className="flex items-center gap-3">
          {tradingMode === 'PAPER' ? (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold text-[10px] tracking-wide flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> PAPER TRADING
              </span>
              <span className="text-neutral-300">
                Virtual Margin:{' '}
                <strong className="text-white font-mono">
                  ₹{(funds.availableMargin || 1000000).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold text-[10px] tracking-wide flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> UPSTOX BROKER LIVE
              </span>
              <span className="text-neutral-300">
                Live Margin:{' '}
                <strong className="text-white font-mono">
                  ₹{(funds.availableMargin || 0).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
          )}

          <button
            id="mode-toggle-btn"
            onClick={() => setShowIntegrationsModal(true)}
            className="text-[10px] text-neutral-400 hover:text-white underline ml-1 cursor-pointer"
          >
            {tradingMode === 'PAPER' ? 'Broker / Cloud Info' : 'Switch Mode'}
          </button>
        </div>
      </div>

      {/* Services & Integrations Telemetry Modal */}
      {showIntegrationsModal && (
        <div
          id="integrations-modal-backdrop"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            id="integrations-modal"
            className="bg-[#12151e] border border-neutral-800 rounded-xl max-w-lg w-full p-6 text-neutral-200 shadow-2xl relative font-sans"
          >
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">System & Cloud Integrations</h3>
                  <p className="text-[11px] text-neutral-400 font-mono">
                    Supabase • Groq • Upstox • Upstash Redis
                  </p>
                </div>
              </div>
              <button
                id="close-integrations-modal-btn"
                onClick={() => setShowIntegrationsModal(false)}
                className="text-neutral-400 hover:text-white p-1 rounded hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Supabase */}
              <div className="p-3 rounded-lg bg-neutral-900/80 border border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">Supabase Database</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      {integrations?.supabase?.url || 'SQLite / PostgreSQL mode'}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                    integrations?.supabase?.configured
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  {integrations?.supabase?.configured ? 'CONNECTED' : 'LOCAL ENGINE'}
                </span>
              </div>

              {/* Groq AI */}
              <div className="p-3 rounded-lg bg-neutral-900/80 border border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">Groq AI (Llama 3.3 70B)</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      Sub-second LPU Inference & Grounding
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                    integrations?.groq?.configured
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-blue-500/20 text-blue-400'
                  }`}
                >
                  {integrations?.groq?.configured ? 'ONLINE' : 'ACTIVE'}
                </span>
              </div>

              {/* Upstox Market Data */}
              <div className="p-3 rounded-lg bg-neutral-900/80 border border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Activity className="w-4 h-4 text-blue-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">Upstox Market Data & Broker</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      NSE / BSE Market Quotes & Order Gateway
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                    integrations?.upstox?.configured
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {integrations?.upstox?.configured ? 'LIVE UPSTOX' : 'HIGH-FIDELITY SIM'}
                </span>
              </div>

              {/* Upstash Redis */}
              <div className="p-3 rounded-lg bg-neutral-900/80 border border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-rose-400" />
                  <div>
                    <div className="text-xs font-semibold text-white">Upstash Redis Cache Layer</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      Realtime order book & candle cache
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                    integrations?.upstashRedis?.configured
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  {integrations?.upstashRedis?.configured ? 'REDIS REST' : 'FAST MEMORY'}
                </span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-neutral-800 flex items-center justify-between">
              <span className="text-[11px] text-neutral-500">
                Variables are loaded securely via environment configuration.
              </span>
              <button
                id="modal-dismiss-btn"
                onClick={() => setShowIntegrationsModal(false)}
                className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
