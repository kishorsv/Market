import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import {
  Settings,
  X,
  User,
  Sliders,
  Moon,
  Sun,
  Bell,
  Radio,
  RefreshCcw,
  Check,
  Shield,
  Zap,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    theme,
    toggleTheme,
    isDayTrader,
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
    addNotification('info', 'Portfolio Reset', `Paper trading account reset to $${capital.toLocaleString()}.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#11131b] border border-[#232738] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#232738] bg-[#151824]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-100">Settings & Platform Config</h3>
              <p className="text-[11px] text-neutral-400">Institutional terminal parameters and preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1.5 rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-6 border-b border-[#232738] bg-[#131622] gap-2">
          <button
            onClick={() => setActiveTab('preferences')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'preferences'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Terminal Preferences</span>
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Trader Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`py-2.5 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'system'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Data Feed Status</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-neutral-200 text-xs">
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              {/* Theme selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-300 block">Terminal Theme</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => { if (isDayTrader) toggleTheme(); }}
                    className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                      !isDayTrader
                        ? 'bg-[#181c2b] border-blue-500/50 text-white shadow-lg'
                        : 'bg-[#141722] border-[#242838] text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-neutral-900 text-blue-400 border border-neutral-750">
                      <Moon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-xs">Deep Space (Dark)</div>
                      <div className="text-[10px] text-neutral-400">Low-glare institutional palette</div>
                    </div>
                  </button>

                  <button
                    onClick={() => { if (!isDayTrader) toggleTheme(); }}
                    className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                      isDayTrader
                        ? 'bg-[#181c2b] border-blue-500/50 text-white shadow-lg'
                        : 'bg-[#141722] border-[#242838] text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-neutral-900 text-amber-400 border border-neutral-750">
                      <Sun className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-xs">Day Trader (Light)</div>
                      <div className="text-[10px] text-neutral-400">High-contrast ambient illumination</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Ticker Frequency */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-300 block">
                  Real-Time Ticker Polling Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { ms: 1000, label: '1 sec (High Freq)' },
                    { ms: 3000, label: '3 sec (Standard)' },
                    { ms: 5000, label: '5 sec (Battery Saver)' },
                  ].map((freq) => (
                    <button
                      key={freq.ms}
                      onClick={() => setTickerIntervalMs(freq.ms)}
                      className={`py-2 px-3 rounded-lg border text-center font-mono text-[11px] transition-colors ${
                        tickerIntervalMs === freq.ms
                          ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-semibold'
                          : 'bg-[#141722] border-[#242838] text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Browser notifications */}
              <div className="p-4 rounded-xl bg-[#141722] border border-[#242838] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-blue-400" />
                  <div>
                    <div className="font-semibold text-neutral-200">OS Desktop Notifications</div>
                    <div className="text-[11px] text-neutral-400">
                      Receive background alert chimes when price thresholds breach
                    </div>
                  </div>
                </div>
                <button
                  onClick={requestNotificationPermission}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    browserNotificationPermission === 'granted'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default'
                      : 'bg-blue-600 hover:bg-blue-500 border-blue-500 text-white'
                  }`}
                >
                  {browserNotificationPermission === 'granted' ? 'Enabled' : 'Allow Access'}
                </button>
              </div>

              {/* Reset paper trading capital */}
              <div className="p-4 rounded-xl bg-[#141722] border border-[#242838] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <RefreshCcw className="w-4 h-4 text-rose-400" />
                    <div>
                      <div className="font-semibold text-neutral-200">Reset Paper Capital</div>
                      <div className="text-[11px] text-neutral-400">
                        Zero out simulated positions and reset portfolio cash
                      </div>
                    </div>
                  </div>
                  {!resetConfirm ? (
                    <button
                      onClick={() => setResetConfirm(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors"
                    >
                      Reset Account
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResetCapital(100000)}
                        className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px]"
                      >
                        Confirm $100K
                      </button>
                      <button
                        onClick={() => setResetConfirm(false)}
                        className="px-2 py-1 rounded bg-neutral-800 text-neutral-400 hover:text-white text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[#141722] border border-[#242838]">
                <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-lg font-mono">
                  IA
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">Institutional Alpha Trader</h4>
                  <p className="text-[11px] text-neutral-400 font-mono">trader@nexora.ai • Tier 1 Primary</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Live Verified Account
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#141722] border border-[#242838]">
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Trading Regime</div>
                  <div className="text-xs font-semibold text-neutral-200 mt-1">Algorithmic & Momentum</div>
                </div>
                <div className="p-3 rounded-xl bg-[#141722] border border-[#242838]">
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Risk Profile</div>
                  <div className="text-xs font-semibold text-neutral-200 mt-1">Aggressive / Multi-Asset</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-3 font-mono text-[11px]">
              <div className="p-3 rounded-xl bg-[#141722] border border-[#242838] flex items-center justify-between">
                <span className="text-neutral-400">SSE Feed Connection</span>
                <span className={`font-semibold flex items-center gap-1.5 ${
                  sseStatus === 'connected' ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {sseStatus.toUpperCase()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#141722] border border-[#242838] flex items-center justify-between">
                <span className="text-neutral-400">Round-Trip Latency</span>
                <span className="text-neutral-200 font-bold">{latencyMs} ms</span>
              </div>
              <div className="p-3 rounded-xl bg-[#141722] border border-[#242838] flex items-center justify-between">
                <span className="text-neutral-400">Backend Engine</span>
                <span className="text-neutral-200 uppercase">{dbType} Engine</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#232738] bg-[#151824] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
