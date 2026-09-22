import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Bell,
  Plus,
  TrendingUp,
  TrendingDown,
  Trash2,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sliders,
  ShieldCheck,
} from 'lucide-react';

export const AlertsPage: React.FC = () => {
  const {
    alerts,
    alertHistory,
    livePrices,
    openAlertModal,
    removePriceAlert,
    rearmPriceAlert,
    toggleMuteAlert,
    clearTriggeredAlerts,
    triggerInstantAlertBreach,
    setSelectedSymbol,
    setActivePage,
  } = useApp();

  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'TRIGGERED' | 'DISABLED'>('ALL');

  const activeCount = alerts.filter((a) => a.status === 'ACTIVE').length;
  const triggeredCount = alerts.filter((a) => a.status === 'TRIGGERED').length;
  const disabledCount = alerts.filter((a) => a.isMuted).length;

  const filteredAlerts = alerts.filter((a) => {
    if (filterTab === 'ACTIVE') return a.status === 'ACTIVE' && !a.isMuted;
    if (filterTab === 'TRIGGERED') return a.status === 'TRIGGERED';
    if (filterTab === 'DISABLED') return a.isMuted;
    return true;
  });

  const handleAssetClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  const formatTimeAgo = (isoString?: string) => {
    if (!isoString) return 'recently';
    try {
      const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
      if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`;
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHrs = Math.floor(diffMin / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return `${Math.floor(diffHrs / 24)}d ago`;
    } catch {
      return 'recently';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#11141e] border border-[#222738] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Alert Center</h1>
            <p className="text-xs text-neutral-400">
              Institutional algorithmic price triggers, threshold monitoring, and notifications
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => triggerInstantAlertBreach()}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 transition-colors flex items-center gap-1.5"
            title="Simulate immediate alert trigger breach"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Test Breach</span>
          </button>
          <button
            onClick={() => openAlertModal()}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Alert</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setFilterTab('ACTIVE')}
          className={`cursor-pointer p-4 rounded-2xl border transition-all ${
            filterTab === 'ACTIVE'
              ? 'bg-[#181c2b] border-blue-500/50 shadow-lg'
              : 'bg-[#121520] border-[#23283a] hover:border-neutral-700'
          }`}
        >
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Active Monitoring</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1 font-tabular">{activeCount}</div>
          <div className="text-[11px] text-neutral-500 mt-1">Live market threshold guards</div>
        </div>

        <div
          onClick={() => setFilterTab('TRIGGERED')}
          className={`cursor-pointer p-4 rounded-2xl border transition-all ${
            filterTab === 'TRIGGERED'
              ? 'bg-[#181c2b] border-amber-500/50 shadow-lg'
              : 'bg-[#121520] border-[#23283a] hover:border-neutral-700'
          }`}
        >
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Triggered Events</div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1 font-tabular">{triggeredCount}</div>
          <div className="text-[11px] text-neutral-500 mt-1">Conditions met during session</div>
        </div>

        <div
          onClick={() => setFilterTab('DISABLED')}
          className={`cursor-pointer p-4 rounded-2xl border transition-all ${
            filterTab === 'DISABLED'
              ? 'bg-[#181c2b] border-neutral-500/50 shadow-lg'
              : 'bg-[#121520] border-[#23283a] hover:border-neutral-700'
          }`}
        >
          <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Muted / Disabled</div>
          <div className="text-2xl font-bold font-mono text-neutral-300 mt-1 font-tabular">{disabledCount}</div>
          <div className="text-[11px] text-neutral-500 mt-1">Silenced rules & notifications</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#23283a] pb-2">
        {(['ALL', 'ACTIVE', 'TRIGGERED', 'DISABLED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilterTab(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              filterTab === tab
                ? 'bg-blue-600 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800/50'
            }`}
          >
            {tab === 'ALL' ? 'All Alerts' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Alert Cards Grid */}
      {filteredAlerts.length === 0 ? (
        <div className="bg-[#121520] border border-[#23283a] rounded-2xl p-12 text-center text-neutral-400 space-y-3">
          <Bell className="w-10 h-10 mx-auto text-neutral-600 opacity-40" />
          <h4 className="font-semibold text-sm text-neutral-300">No alerts found</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            {filterTab === 'ALL'
              ? 'Create price target alerts to monitor upside breakouts or downside supports automatically.'
              : `No ${filterTab.toLowerCase()} alerts match this filter.`}
          </p>
          <button
            onClick={() => openAlertModal('NVDA')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors"
          >
            Create Alert
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAlerts.map((alert) => {
            const live = livePrices[alert.symbol];
            const currentPrice = live?.price ?? alert.targetPrice;
            const diff = alert.targetPrice - currentPrice;
            const diffPct = currentPrice > 0 ? (diff / currentPrice) * 100 : 0;
            const isTriggered = alert.status === 'TRIGGERED';
            const isMuted = alert.isMuted;

            return (
              <div
                key={alert.id}
                className={`bg-[#121520] border rounded-2xl p-5 shadow-lg space-y-3 transition-all relative overflow-hidden ${
                  isTriggered
                    ? 'border-amber-500/40 bg-[#16171f]'
                    : isMuted
                    ? 'border-neutral-800 opacity-70'
                    : 'border-[#23283a] hover:border-neutral-600'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => handleAssetClick(alert.symbol)}
                      className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold flex items-center justify-center text-xs font-mono border border-neutral-700 transition-colors"
                    >
                      {alert.symbol}
                    </button>
                    <div>
                      <div className="font-bold text-white text-sm flex items-center gap-2">
                        <span>{alert.symbol}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isTriggered
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : isMuted
                            ? 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {isTriggered ? 'Triggered' : isMuted ? 'Muted' : 'Active'}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate max-w-[150px]">
                        {alert.stockName || 'Equity Asset'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleMuteAlert(alert.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                      title={isMuted ? 'Unmute alert' : 'Mute alert'}
                    >
                      {isMuted ? <VolumeX className="w-3.5 h-3.5 text-neutral-500" /> : <Volume2 className="w-3.5 h-3.5 text-neutral-300" />}
                    </button>
                    <button
                      onClick={() => removePriceAlert(alert.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-neutral-800 transition-colors"
                      title="Delete alert"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Condition Box */}
                <div className="p-3 rounded-xl bg-[#161926] border border-[#212536] space-y-1">
                  <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                    <span>Target Condition</span>
                    <span className="font-mono text-white font-bold">
                      Price {alert.condition === 'ABOVE' ? '≥' : '≤'} ${alert.targetPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-400 flex items-center justify-between">
                    <span>Live Market Price</span>
                    <span className="font-mono text-neutral-200">
                      ${currentPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-400 flex items-center justify-between font-tabular">
                    <span>Distance to Breach</span>
                    <span className={`font-mono font-semibold ${
                      diff >= 0 ? 'text-blue-400' : 'text-neutral-400'
                    }`}>
                      {diff > 0 ? '+' : ''}${diff.toFixed(2)} ({diffPct > 0 ? '+' : ''}{diffPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                {/* Footer status & rearm */}
                <div className="flex items-center justify-between pt-1 text-[10px] text-neutral-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Created {formatTimeAgo(alert.createdAt)}</span>
                  </span>

                  {isTriggered && (
                    <button
                      onClick={() => rearmPriceAlert(alert.id)}
                      className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Rearm</span>
                    </button>
                  )}
                </div>

                {/* Left accent border */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                  isTriggered ? 'bg-amber-500' : isMuted ? 'bg-neutral-600' : 'bg-emerald-500'
                }`} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
