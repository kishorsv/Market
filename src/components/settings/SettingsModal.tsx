import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import { THEME_OPTIONS } from '../common/ThemeSwitcher';
import {
  Settings,
  X,
  User,
  Sliders,
  Bell,
  Radio,
  RefreshCcw,
  Check,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    theme,
    setTheme,
    tickerIntervalMs,
    setTickerIntervalMs,
    browserNotificationPermission,
    requestNotificationPermission,
    resetPaperPortfolio,
    addNotification,
  } = useApp();

  const { status: sseStatus, latencyMs, dbType } = useRealtimeMarket();

  const [activeTab, setActiveTab] = useState<'preferences' | 'profile' | 'system'>('preferences');
  const [resetConfirm, setResetConfirm] = useState(false);

  if (!isOpen) return null;

  const handleResetCapital = (capital: number) => {
    resetPaperPortfolio(capital);
    setResetConfirm(false);
    addNotification('info', 'Portfolio Reset', `Paper trading account reset to ₹${capital.toLocaleString('en-IN')}.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-surface border border-hairline rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-sidebar">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/12 text-accent">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Settings & Appearance</h3>
              <p className="text-xs text-ink-muted">Workspace color palette and trading preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-ink-muted hover:text-ink p-1.5 rounded-lg hover:bg-elevated transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-6 border-b border-hairline bg-sidebar gap-2">
          <button
            onClick={() => setActiveTab('preferences')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'preferences'
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Preferences</span>
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Trader Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'system'
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Data Feed</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-ink text-xs">
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              {/* 4-Theme Palette Selection */}
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-ink block">Website Color Palette</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setTheme(opt.id)}
                        className={`p-3.5 rounded-xl border flex flex-col gap-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-accent/10 border-accent text-ink'
                            : 'bg-inset border-hairline text-ink-secondary hover:border-hairline-strong hover:text-ink'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5">
                            {opt.swatches.map((hex, idx) => (
                              <span
                                key={idx}
                                className="w-3.5 h-3.5 rounded-full border border-hairline-strong"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-accent" />}
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-ink">{opt.name}</div>
                          <div className="text-[11px] text-ink-secondary leading-snug mt-0.5">
                            {opt.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ticker Frequency */}
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-ink block">
                  Real-Time Ticker Polling Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { ms: 1000, label: '1 sec (Fast)' },
                    { ms: 3000, label: '3 sec (Standard)' },
                    { ms: 5000, label: '5 sec (Eco)' },
                  ].map((freq) => (
                    <button
                      key={freq.ms}
                      onClick={() => setTickerIntervalMs(freq.ms)}
                      className={`py-2 px-3 rounded-lg border text-center font-mono text-[11px] transition-colors cursor-pointer ${
                        tickerIntervalMs === freq.ms
                          ? 'bg-accent/15 border-accent text-accent font-semibold'
                          : 'bg-inset border-hairline text-ink-secondary hover:border-hairline-strong hover:text-ink'
                      }`}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Browser notifications */}
              <div className="p-4 rounded-xl bg-inset border border-hairline flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-accent shrink-0" />
                  <div>
                    <div className="font-semibold text-ink">Desktop Notifications</div>
                    <div className="text-[11px] text-ink-secondary">
                      Receive alert chimes when price thresholds breach
                    </div>
                  </div>
                </div>
                <button
                  onClick={requestNotificationPermission}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    browserNotificationPermission === 'granted'
                      ? 'bg-emerald-500/12 border border-emerald-500/30 text-emerald-500 cursor-default'
                      : 'bg-accent hover:bg-accent-hover text-accent-contrast'
                  }`}
                >
                  {browserNotificationPermission === 'granted' ? 'Enabled' : 'Allow Access'}
                </button>
              </div>

              {/* Reset paper trading capital */}
              <div className="p-4 rounded-xl bg-inset border border-hairline flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <RefreshCcw className="w-4 h-4 text-rose-500 shrink-0" />
                  <div>
                    <div className="font-semibold text-ink">Reset Paper Capital</div>
                    <div className="text-[11px] text-ink-secondary">
                      Zero out simulated positions and reset portfolio cash
                    </div>
                  </div>
                </div>
                {!resetConfirm ? (
                  <button
                    onClick={() => setResetConfirm(true)}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-500/12 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Reset Account
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResetCapital(100000)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      Confirm Reset
                    </button>
                    <button
                      onClick={() => setResetConfirm(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-elevated text-ink-secondary hover:text-ink text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-inset border border-hairline">
                <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center font-bold text-lg font-mono">
                  TA
                </div>
                <div>
                  <h4 className="font-bold text-sm text-ink">Institutional Alpha Trader</h4>
                  <p className="text-[11px] text-ink-secondary font-mono mt-0.5">
                    trader@nexora.ai · Verified Account
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-inset border border-hairline">
                  <div className="text-[11px] text-ink-muted">Trading Regime</div>
                  <div className="text-xs font-semibold text-ink mt-1">Algorithmic & Momentum</div>
                </div>
                <div className="p-3.5 rounded-xl bg-inset border border-hairline">
                  <div className="text-[11px] text-ink-muted">Risk Profile</div>
                  <div className="text-xs font-semibold text-ink mt-1">Multi-Asset Active</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3.5 rounded-xl bg-inset border border-hairline flex items-center justify-between">
                <span className="text-ink-secondary">SSE Feed Connection</span>
                <span className={`font-semibold ${sseStatus === 'connected' ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {sseStatus === 'connected' ? 'Connected' : 'Connecting'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-inset border border-hairline flex items-center justify-between">
                <span className="text-ink-secondary">Round-Trip Latency</span>
                <span className="text-ink font-semibold tabular-nums">{latencyMs} ms</span>
              </div>
              <div className="p-3.5 rounded-xl bg-inset border border-hairline flex items-center justify-between">
                <span className="text-ink-secondary">Backend Storage</span>
                <span className="text-ink uppercase">{dbType}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-hairline bg-sidebar flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-accent hover:bg-accent-hover text-accent-contrast transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
