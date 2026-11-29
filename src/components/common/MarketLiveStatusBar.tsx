import React, { useState, useEffect } from 'react';
import {
  Activity,
  Clock,
  ShieldCheck,
  Zap,
  Database,
  X,
  CheckCircle2,
  Layers,
  Cpu,
} from 'lucide-react';
import { MarketStatus } from '../../../lib/market-data/types';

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
        className="w-full bg-sidebar border-b border-hairline text-xs py-2 px-4 sm:px-6 text-ink-secondary flex flex-wrap items-center justify-between gap-3 select-none"
        id="market-live-status-bar"
      >
        {/* Left: Clean Unboxed Market Session Metadata */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-ink">
            <Clock className="w-3.5 h-3.5 text-accent" />
            <span>NSE</span>
            <span aria-hidden="true" className="text-ink-muted">·</span>
            <span
              className={`font-medium ${
                marketStatus?.session === 'REGULAR'
                  ? 'text-emerald-500'
                  : marketStatus?.session === 'PRE_OPEN'
                  ? 'text-amber-500'
                  : 'text-ink-secondary'
              }`}
            >
              {marketStatus?.session === 'PRE_OPEN'
                ? 'Pre-Open'
                : marketStatus?.session === 'CLOSED'
                ? 'Closed'
                : 'Regular Session'}
            </span>
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-ink-muted">·</span>
          <span className="hidden sm:inline text-ink-muted font-mono text-[11px]">
            Closes 15:30 IST
          </span>

          <button
            id="integrations-telemetry-btn"
            onClick={() => setShowIntegrationsModal(true)}
            className="hidden lg:inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink underline-offset-4 hover:underline transition-colors cursor-pointer ml-2"
          >
            <Layers className="w-3.5 h-3.5 text-accent" />
            <span>Connections</span>
          </button>
        </div>

        {/* Right: Trading Mode & Available Margin */}
        <div className="flex items-center gap-3 text-xs">
          {tradingMode === 'PAPER' ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-medium text-accent">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Paper Trading</span>
              </span>
              <span aria-hidden="true" className="text-ink-muted">·</span>
              <span className="text-ink-secondary">
                Virtual Margin{' '}
                <strong className="text-ink font-mono tabular-nums font-semibold">
                  ₹{(funds.availableMargin || 1000000).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-medium text-emerald-500">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Upstox Live</span>
              </span>
              <span aria-hidden="true" className="text-ink-muted">·</span>
              <span className="text-ink-secondary">
                Live Margin{' '}
                <strong className="text-ink font-mono tabular-nums font-semibold">
                  ₹{(funds.availableMargin || 0).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
          )}

          <button
            id="mode-toggle-btn"
            onClick={() => setShowIntegrationsModal(true)}
            className="text-xs text-ink-muted hover:text-accent transition-colors underline underline-offset-4 cursor-pointer"
          >
            {tradingMode === 'PAPER' ? 'Broker Setup' : 'Switch Mode'}
          </button>
        </div>
      </div>

      {/* Services & Integrations Modal */}
      {showIntegrationsModal && (
        <div
          id="integrations-modal-backdrop"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            id="integrations-modal"
            className="bg-surface border border-hairline rounded-2xl max-w-lg w-full p-6 text-ink shadow-2xl relative font-sans"
          >
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent/12 text-accent flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">System & Cloud Integrations</h3>
                  <p className="text-xs text-ink-muted">
                    Supabase · Groq · Upstox · Upstash Redis
                  </p>
                </div>
              </div>
              <button
                id="close-integrations-modal-btn"
                onClick={() => setShowIntegrationsModal(false)}
                className="text-ink-muted hover:text-ink p-1.5 rounded-lg hover:bg-elevated transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-hairline">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Database className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-ink">Supabase Database</div>
                    <div className="text-[11px] text-ink-muted font-mono">
                      {integrations?.supabase?.url || 'SQLite / PostgreSQL mode'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-ink-secondary shrink-0">
                  {integrations?.supabase?.configured ? 'Connected' : 'Local Engine'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Zap className="w-4 h-4 text-accent shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-ink">Groq AI Inference</div>
                    <div className="text-[11px] text-ink-muted">
                      Low-latency market analysis & grounding
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-emerald-500 shrink-0">
                  {integrations?.groq?.configured ? 'Online' : 'Active'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Activity className="w-4 h-4 text-ai shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-ink">Upstox Market Data & Broker</div>
                    <div className="text-[11px] text-ink-muted">
                      NSE / BSE Market Quotes & Order Gateway
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-accent shrink-0">
                  {integrations?.upstox?.configured ? 'Live Upstox' : 'Simulated Feed'}
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-ink-secondary shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-ink">Upstash Redis Cache</div>
                    <div className="text-[11px] text-ink-muted">
                      Order book & candle response cache
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-ink-secondary shrink-0">
                  {integrations?.upstashRedis?.configured ? 'Redis REST' : 'Memory Cache'}
                </span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-hairline flex items-center justify-between gap-4">
              <span className="text-[11px] text-ink-muted">
                Credentials are managed via server environment variables.
              </span>
              <button
                id="modal-dismiss-btn"
                onClick={() => setShowIntegrationsModal(false)}
                className="px-4 py-2 bg-accent hover:bg-accent-hover text-accent-contrast rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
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
