import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { StockSummary, AlertCondition } from '../../types/stock';
import { PriceAlertModal } from '../alerts/PriceAlertModal';
import { WatchlistTreemapHeatmap } from '../dashboard/WatchlistTreemapHeatmap';
import { Sparkline } from '../common/Sparkline';
import {
  Bookmark,
  TrendingUp,
  TrendingDown,
  Trash2,
  ExternalLink,
  Download,
  Plus,
  Zap,
  Bell,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  ShieldCheck,
  Clock,
  Filter,
  Check,
  Layers,
  Target,
  CheckCheck,
  Sparkles,
  Sliders,
  BellRing,
} from 'lucide-react';

export const WatchlistPage: React.FC = () => {
  const {
    watchlist,
    removeFromWatchlist,
    setSelectedSymbol,
    setActivePage,
    setIsSearchOpen,
    alerts,
    alertHistory,
    livePrices,
    isLiveTickerActive,
    setIsLiveTickerActive,
    tickerIntervalMs,
    setTickerIntervalMs,
    browserNotificationPermission,
    requestNotificationPermission,
    sendTestNotification,
    addPriceAlert,
    addBatchPriceAlerts,
    clearAlertsForSymbols,
    removePriceAlert,
    rearmPriceAlert,
    toggleMuteAlert,
    clearTriggeredAlerts,
    simulateMarketTick,
    triggerInstantAlertBreach,
    openAlertModal,
    isAlertModalOpen,
    closeAlertModal,
    alertModalTargetSymbol,
    openTradeModal,
  } = useApp();

  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'securities' | 'alerts' | 'history' | 'heatmap'>('securities');
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'ACTIVE' | 'TRIGGERED'>('ALL');

  // 1-Click Price Target configuration & state
  type TargetStrategy = 'AI_30D' | 'BREAKOUT_5' | 'BREAKOUT_10' | 'SUPPORT_5' | 'HIGH_52W';
  const [selectedStrategy, setSelectedStrategy] = useState<TargetStrategy>('AI_30D');
  const [replaceExistingTargets, setReplaceExistingTargets] = useState<boolean>(true);
  const [isApplyingBatch, setIsApplyingBatch] = useState<boolean>(false);
  const [justApplied, setJustApplied] = useState<boolean>(false);

  const strategyOptions: {
    id: TargetStrategy;
    label: string;
    description: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'AI_30D',
      label: 'AI 30D Consensus',
      description: 'Model-driven forecast target from 30-day predictive engine',
      badge: 'Smart ML',
      icon: Sparkles,
    },
    {
      id: 'BREAKOUT_5',
      label: '+5% Breakout',
      description: 'Upside momentum target set 5% above live price',
      badge: '+5% Target',
      icon: TrendingUp,
    },
    {
      id: 'BREAKOUT_10',
      label: '+10% Rally Peak',
      description: 'Extended expansion target set 10% above live price',
      badge: '+10% Target',
      icon: Zap,
    },
    {
      id: 'SUPPORT_5',
      label: '-5% Support Floor',
      description: 'Risk floor / stop breach alert set 5% below live price',
      badge: '-5% Floor',
      icon: ShieldCheck,
    },
    {
      id: 'HIGH_52W',
      label: '52-Week High Breakout',
      description: 'Resistance alert set at annual 52-week peak price',
      badge: '52W Peak',
      icon: Target,
    },
  ];

  const computeTargetForStock = (stock: StockSummary, strategy: TargetStrategy) => {
    const live = livePrices[stock.symbol];
    const currentPrice = live?.price ?? stock.price;
    let targetPrice = currentPrice;
    let condition: AlertCondition = 'ABOVE';
    let note = '';

    switch (strategy) {
      case 'AI_30D': {
        const aiTarget = stock.aiSignal?.targetPrice30d;
        if (aiTarget && aiTarget > 0 && Math.abs(aiTarget - currentPrice) > 0.05) {
          targetPrice = aiTarget;
          condition = aiTarget >= currentPrice ? 'ABOVE' : 'BELOW';
        } else {
          targetPrice = currentPrice * 1.05;
          condition = 'ABOVE';
        }
        note = `AI 30D Consensus ($${targetPrice.toFixed(2)})`;
        break;
      }
      case 'BREAKOUT_5': {
        targetPrice = currentPrice * 1.05;
        condition = 'ABOVE';
        note = `+5% Watchlist Upside Target`;
        break;
      }
      case 'BREAKOUT_10': {
        targetPrice = currentPrice * 1.10;
        condition = 'ABOVE';
        note = `+10% Watchlist Rally Target`;
        break;
      }
      case 'SUPPORT_5': {
        targetPrice = currentPrice * 0.95;
        condition = 'BELOW';
        note = `-5% Watchlist Support Floor`;
        break;
      }
      case 'HIGH_52W': {
        targetPrice =
          stock.fiftyTwoWeekHigh && stock.fiftyTwoWeekHigh > currentPrice
            ? stock.fiftyTwoWeekHigh
            : currentPrice * 1.12;
        condition = 'ABOVE';
        note = `52W High Breakout Target`;
        break;
      }
    }

    const diff = targetPrice - currentPrice;
    const diffPct = currentPrice > 0 ? (diff / currentPrice) * 100 : 0;

    return {
      symbol: stock.symbol,
      stockName: stock.name,
      currentPrice,
      targetPrice: Number(targetPrice.toFixed(2)),
      condition,
      note,
      diff,
      diffPct,
    };
  };

  const handleOneClickSetTargets = async (overrideStrategy?: TargetStrategy) => {
    if (stocks.length === 0) return;
    const strategyToUse = overrideStrategy || selectedStrategy;
    setIsApplyingBatch(true);

    try {
      if (browserNotificationPermission === 'default') {
        requestNotificationPermission().catch(() => {});
      }

      const alertList = stocks.map((stock) => {
        const computed = computeTargetForStock(stock, strategyToUse);
        return {
          symbol: computed.symbol,
          stockName: computed.stockName,
          targetPrice: computed.targetPrice,
          condition: computed.condition,
          note: computed.note,
        };
      });

      const stratMeta = strategyOptions.find((s) => s.id === strategyToUse);

      addBatchPriceAlerts(alertList, {
        replaceExisting: replaceExistingTargets,
        strategyLabel: stratMeta?.label || 'Watchlist Targets',
      });

      setJustApplied(true);
      setTimeout(() => {
        setJustApplied(false);
      }, 3500);
    } catch (err) {
      console.error('Failed to set batch price alerts:', err);
    } finally {
      setIsApplyingBatch(false);
    }
  };

  const handleClearWatchlistTargets = () => {
    if (stocks.length === 0) return;
    clearAlertsForSymbols(stocks.map((s) => s.symbol));
  };

  const watchlistSymbols = new Set(stocks.map((s) => s.symbol));
  const watchlistAlertsCount = alerts.filter(
    (a) => watchlistSymbols.has(a.symbol) && a.status === 'ACTIVE'
  ).length;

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
    const headers = [
      'Symbol',
      'Name',
      'LivePrice',
      'ChangePercent',
      'Sector',
      'AISignal',
      'ConfiguredThresholds',
    ];

    const rows = stocks.map((s) => {
      const live = livePrices[s.symbol];
      const price = live?.price || s.price;
      const changePct = live?.changePercent ?? s.changePercent;
      const stockAlerts = alerts
        .filter((a) => a.symbol === s.symbol)
        .map((a) => `${a.condition} $${a.targetPrice} (${a.status})`)
        .join('; ');

      return [
        s.symbol,
        `"${s.name}"`,
        price.toFixed(2),
        changePct,
        `"${s.sector}"`,
        s.aiSignal.direction,
        `"${stockAlerts || 'None'}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nexora_watchlist_alerts_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;
  const triggeredAlertsCount = alerts.filter((a) => a.status === 'TRIGGERED').length;

  const filteredAlerts = alerts.filter((a) => {
    if (alertFilter === 'ACTIVE') return a.status === 'ACTIVE';
    if (alertFilter === 'TRIGGERED') return a.status === 'TRIGGERED';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Bookmark className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white">Monitored Watchlist & Alerts</h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-semibold font-mono">
                {stocks.length} Assets • {alerts.length} Thresholds
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Real-time market price monitoring with browser notifications when support/resistance thresholds breach.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="btn-one-click-targets-header"
            onClick={() => handleOneClickSetTargets()}
            disabled={stocks.length === 0 || isApplyingBatch}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md ${
              justApplied
                ? 'bg-emerald-600 text-white shadow-emerald-500/30 ring-2 ring-emerald-400/40'
                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:via-teal-500 hover:to-cyan-500 text-white shadow-emerald-950/40 hover:shadow-emerald-500/20'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            title="1-Click: Set target price alerts for every stock in your watchlist"
          >
            {isApplyingBatch ? (
              <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : justApplied ? (
              <CheckCheck className="w-4 h-4 text-emerald-100 animate-bounce" />
            ) : (
              <Target className="w-4 h-4 text-emerald-200" />
            )}
            <span>{justApplied ? 'All Targets Armed!' : '1-Click Price Targets'}</span>
            <span className="px-1.5 py-0.5 rounded bg-black/30 text-[10px] font-mono font-semibold">
              {stocks.length}
            </span>
          </button>

          <button
            onClick={() => openAlertModal()}
            className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span>Custom Alert</span>
          </button>

          <button
            onClick={() => setIsSearchOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Symbol</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={stocks.length === 0}
            className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-200 text-xs font-semibold border border-neutral-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Export CSV with thresholds"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Real-time Ticker & Alert Notification Control Ribbon */}
      <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        {/* Left: Ticker status & play/pause/frequency */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isLiveTickerActive ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'
              }`}
            />
            <span className="font-bold text-neutral-200">
              {isLiveTickerActive ? 'LIVE PRICE STREAM' : 'TICKER PAUSED'}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-neutral-950 px-1.5 py-1 rounded-lg border border-neutral-800">
            <button
              onClick={() => setIsLiveTickerActive(!isLiveTickerActive)}
              className={`p-1 rounded text-xs transition-colors ${
                isLiveTickerActive
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
              }`}
              title={isLiveTickerActive ? 'Pause Stream' : 'Resume Stream'}
            >
              {isLiveTickerActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={simulateMarketTick}
              className="px-2 py-0.5 rounded text-[11px] font-semibold bg-neutral-850 hover:bg-neutral-800 text-neutral-300 transition-colors"
              title="Force an immediate price tick across all monitored stocks"
            >
              Tick Now
            </button>

            <span className="text-neutral-600 px-1">|</span>

            {/* Speed selection */}
            {[
              { ms: 1500, label: '1.5s' },
              { ms: 3500, label: '3.5s' },
              { ms: 6000, label: '6s' },
            ].map((speed) => (
              <button
                key={speed.ms}
                onClick={() => setTickerIntervalMs(speed.ms)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                  tickerIntervalMs === speed.ms
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {speed.label}
              </button>
            ))}
          </div>

          {/* Instant Test Breach Button */}
          <button
            onClick={() => triggerInstantAlertBreach()}
            className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold transition-colors flex items-center gap-1"
            title="Instantly simulates a target breach to demonstrate browser notification and audio chime"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Test Alert Breach</span>
          </button>
        </div>

        {/* Right: Browser notification permission indicator */}
        <div className="flex items-center gap-2">
          {browserNotificationPermission === 'granted' ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold text-[11px]">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Browser Notifications: Enabled</span>
              </span>
              <button
                onClick={() => sendTestNotification()}
                className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-[11px] font-medium border border-neutral-750 flex items-center gap-1"
                title="Send a sample desktop notification"
              >
                <Volume2 className="w-3 h-3 text-neutral-400" />
                <span>Test Ping</span>
              </button>
            </div>
          ) : (
            <button
              onClick={requestNotificationPermission}
              className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Bell className="w-3.5 h-3.5 animate-bounce" />
              <span>Enable Desktop Notifications</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-neutral-800 pb-2">
        <button
          onClick={() => setActiveTab('securities')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'securities'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Monitored Securities ({stocks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'alerts'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Active Price Thresholds ({activeAlertsCount})</span>
          {triggeredAlertsCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-neutral-950 font-black text-[10px]">
              {triggeredAlertsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Breach History ({alertHistory.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('heatmap')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'heatmap'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Treemap Heatmap</span>
        </button>
      </div>

      {/* TAB 1: Monitored Securities Table */}
      {activeTab === 'securities' && (
        <>
          {stocks.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center text-neutral-400 space-y-3">
              <Bookmark className="w-10 h-10 mx-auto text-neutral-600" />
              <h3 className="text-base font-bold text-white">Your Watchlist is Empty</h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                Search for any stock or explore the market directory to bookmark assets and set target alerts.
              </p>
              <button
                onClick={() => setIsSearchOpen(true)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 inline-block"
              >
                Search Securities
              </button>
            </div>
          ) : (
            <>
              {/* 1-Click Watchlist Price Target Automation Panel */}
              <div className="bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-950 border border-neutral-800 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-0.5">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-white">1-Click Watchlist Price Targets</h3>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold font-mono">
                          All {stocks.length} Monitored Stocks
                        </span>
                        {watchlistAlertsCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-medium">
                            {watchlistAlertsCount} active alert{watchlistAlertsCount > 1 ? 's' : ''} armed
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400 mt-1">
                        Instantly arm real-time desktop price target breach notifications for every stock in your watchlist with a single click.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      id="btn-one-click-targets-panel"
                      onClick={() => handleOneClickSetTargets()}
                      disabled={isApplyingBatch}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg ${
                        justApplied
                          ? 'bg-emerald-600 text-white shadow-emerald-500/30 ring-2 ring-emerald-400/40'
                          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:via-teal-500 hover:to-cyan-500 text-white shadow-emerald-950/40 hover:scale-[1.02]'
                      }`}
                      title="Apply price target alerts to all stocks in your watchlist"
                    >
                      {isApplyingBatch ? (
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      ) : justApplied ? (
                        <CheckCheck className="w-4 h-4 text-emerald-100 animate-bounce" />
                      ) : (
                        <Zap className="w-4 h-4 text-emerald-200" />
                      )}
                      <span>
                        {justApplied
                          ? 'All Watchlist Targets Set!'
                          : `⚡ 1-Click Set All Targets (${stocks.length})`}
                      </span>
                    </button>

                    {watchlistAlertsCount > 0 && (
                      <button
                        onClick={handleClearWatchlistTargets}
                        className="px-3 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-400 hover:text-rose-400 border border-neutral-700 text-xs font-semibold transition-colors"
                        title="Clear all alerts for currently watchlisted stocks"
                      >
                        Clear Watchlist Alerts
                      </button>
                    )}
                  </div>
                </div>

                {/* Target Formula / Strategy Presets */}
                <div className="pt-2 border-t border-neutral-800/80">
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Choose Target Formula (Applied on 1-Click)</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-neutral-400">
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={replaceExistingTargets}
                          onChange={(e) => setReplaceExistingTargets(e.target.checked)}
                          className="rounded border-neutral-700 bg-neutral-950 text-blue-600 focus:ring-0 w-3.5 h-3.5"
                        />
                        <span className="text-[11px] text-neutral-400">Replace existing active targets</span>
                      </label>
                      <span className="text-neutral-700">•</span>
                      {browserNotificationPermission === 'granted' ? (
                        <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Desktop Popups Active
                        </span>
                      ) : (
                        <button
                          onClick={requestNotificationPermission}
                          className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition-colors"
                        >
                          <BellRing className="w-3 h-3" />
                          Enable Browser Alerts
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {strategyOptions.map((strat) => {
                      const Icon = strat.icon;
                      const isSelected = selectedStrategy === strat.id;

                      return (
                        <button
                          key={strat.id}
                          onClick={() => {
                            setSelectedStrategy(strat.id);
                          }}
                          className={`p-3 rounded-xl text-left border transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'bg-blue-600/15 border-blue-500/60 text-white ring-1 ring-blue-500/30 shadow-sm'
                              : 'bg-neutral-950/60 border-neutral-800/80 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40 hover:border-neutral-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <div className="flex items-center gap-1.5">
                              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-neutral-500'}`} />
                              <span className="font-bold text-xs">{strat.label}</span>
                            </div>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${
                                isSelected
                                  ? 'bg-blue-500/25 text-blue-300'
                                  : 'bg-neutral-800 text-neutral-400'
                              }`}
                            >
                              {strat.badge}
                            </span>
                          </div>
                          <p className="text-[10px] text-neutral-500 leading-tight">
                            {strat.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Preview Target Badges */}
                <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400">
                    <span className="font-semibold text-neutral-300">
                      Target Price Preview for {strategyOptions.find((s) => s.id === selectedStrategy)?.label}:
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      Calculated against current live market stream
                    </span>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                    {stocks.map((stock) => {
                      const computed = computeTargetForStock(stock, selectedStrategy);
                      const isAbove = computed.condition === 'ABOVE';
                      const isUp = computed.diff >= 0;

                      return (
                        <div
                          key={stock.symbol}
                          className="flex-shrink-0 px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] font-mono flex items-center gap-1.5"
                        >
                          <span className="font-bold text-white">{stock.symbol}</span>
                          <span className="text-neutral-500 text-[10px]">
                            ${computed.currentPrice.toFixed(2)}
                          </span>
                          <span className="text-neutral-600">→</span>
                          <span
                            className={`font-bold flex items-center gap-0.5 ${
                              isAbove ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            <span>{isAbove ? '≥' : '≤'}</span>
                            <span>${computed.targetPrice.toFixed(2)}</span>
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              isUp ? 'text-emerald-500' : 'text-rose-500'
                            }`}
                          >
                            ({isUp ? '+' : ''}
                            {computed.diffPct.toFixed(1)}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
                    <tr>
                      <th className="p-3">Asset</th>
                      <th className="p-3">Live Market Price</th>
                      <th className="p-3">24h Change</th>
                      <th className="p-3">Market Cap</th>
                      <th className="p-3">Mini Chart</th>
                      <th className="p-3">Active Alert Thresholds</th>
                      <th className="p-3">AI Signal Outlook</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60 font-mono">
                    {stocks.map((stock) => {
                      const live = livePrices[stock.symbol];
                      const currentPrice = live?.price ?? stock.price;
                      const currentChangePercent = live?.changePercent ?? stock.changePercent;
                      const tickDir = live?.tickDirection ?? 'neutral';

                      const stockAlerts = alerts.filter((a) => a.symbol === stock.symbol);
                      const isBull = stock.aiSignal.direction === 'BULLISH';

                      return (
                        <tr key={stock.symbol} className="hover:bg-neutral-800/40 transition-colors">
                          <td className="p-3 font-sans">
                            <div className="font-bold text-white text-sm flex items-center gap-1.5">
                              <span>{stock.symbol}</span>
                              {stockAlerts.some((a) => a.status === 'ACTIVE') && (
                                <span
                                  className="w-2 h-2 rounded-full bg-blue-400 animate-ping"
                                  title="Active Price Alert Monitoring"
                                />
                              )}
                            </div>
                            <div className="text-[11px] text-neutral-400 truncate max-w-[180px]">
                              {stock.name}
                            </div>
                          </td>

                          {/* Live Price with Tick Flashing Indicator */}
                          <td className="p-3 font-bold text-sm sm:text-base">
                            <span
                              className={`px-2 py-0.5 rounded transition-all duration-300 inline-block font-mono ${
                                tickDir === 'up'
                                  ? 'bg-emerald-500/25 text-emerald-300 font-extrabold scale-105'
                                  : tickDir === 'down'
                                  ? 'bg-rose-500/25 text-rose-300 font-extrabold scale-105'
                                  : 'text-white'
                              }`}
                            >
                              ${currentPrice.toFixed(2)}
                            </span>
                            {live?.lastTickTime && (
                              <div className="text-[10px] text-neutral-500 font-sans font-normal mt-0.5">
                                tick: {live.lastTickTime}
                              </div>
                            )}
                          </td>

                          <td
                            className={`p-3 font-bold ${
                              currentChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {currentChangePercent >= 0 ? '+' : ''}
                            {currentChangePercent.toFixed(2)}%
                          </td>

                          {/* Market Cap */}
                          <td className="p-3 font-mono text-neutral-300">
                            ${((stock.marketCap || 2.5e12) / 1e9).toFixed(1)}B
                          </td>

                          {/* Mini Sparkline */}
                          <td className="p-3">
                            <div className="w-20 h-6">
                              <Sparkline
                                data={[
                                  currentPrice * (1 - (currentChangePercent / 100) * 0.8),
                                  currentPrice * (1 - (currentChangePercent / 100) * 0.4),
                                  currentPrice * (1 - (currentChangePercent / 100) * 0.6),
                                  currentPrice * (1 - (currentChangePercent / 100) * 0.2),
                                  currentPrice,
                                ]}
                                width={80}
                                height={24}
                                isPositive={currentChangePercent >= 0}
                                strokeWidth={1.5}
                              />
                            </div>
                          </td>

                          {/* Alert Thresholds Column */}
                          <td className="p-3 font-sans">
                            <div className="flex items-center gap-1.5 flex-wrap max-w-xs">
                              {stockAlerts.length === 0 ? (
                                <button
                                  onClick={() => openAlertModal(stock.symbol)}
                                  className="px-2 py-1 rounded-md bg-neutral-800/80 hover:bg-neutral-750 text-neutral-400 hover:text-neutral-200 text-[11px] font-semibold border border-neutral-700/60 flex items-center gap-1 transition-colors"
                                >
                                  <Bell className="w-3 h-3 text-neutral-500" />
                                  <span>+ Set Threshold</span>
                                </button>
                              ) : (
                                <>
                                  {stockAlerts.map((alt) => {
                                    const isAbove = alt.condition === 'ABOVE';
                                    const isTriggered = alt.status === 'TRIGGERED';

                                    return (
                                      <div
                                        key={alt.id}
                                        onClick={() => openAlertModal(stock.symbol)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer transition-all flex items-center gap-1 ${
                                          isTriggered
                                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                            : isAbove
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30'
                                        }`}
                                        title={`${alt.note || 'Click to edit'} - Status: ${alt.status}`}
                                      >
                                        {isTriggered ? (
                                          <AlertTriangle className="w-3 h-3 text-amber-400" />
                                        ) : isAbove ? (
                                          <TrendingUp className="w-3 h-3" />
                                        ) : (
                                          <TrendingDown className="w-3 h-3" />
                                        )}
                                        <span>
                                          {isAbove ? '≥' : '≤'} ${alt.targetPrice.toFixed(2)}
                                        </span>
                                        {isTriggered && <span className="text-[9px] uppercase">HIT</span>}
                                      </div>
                                    );
                                  })}

                                  <button
                                    onClick={() => openAlertModal(stock.symbol)}
                                    className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
                                    title="Add another threshold"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>

                          <td className="p-3 font-sans text-neutral-300">{stock.sector}</td>

                          <td className="p-3 font-sans">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 ${
                                isBull
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              }`}
                            >
                              <Zap className="w-3 h-3" />
                              <span>
                                {stock.aiSignal.direction} ({stock.aiSignal.score}%)
                              </span>
                            </span>
                          </td>

                          <td className="p-3 text-right font-sans">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openTradeModal(stock.symbol, 'BUY')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-colors"
                                title="Execute Paper Trade"
                              >
                                Trade
                              </button>

                              <button
                                onClick={() => openAlertModal(stock.symbol)}
                                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-amber-500/20 hover:text-amber-400 text-neutral-300 transition-colors"
                                title="Configure Price Alert Threshold"
                              >
                                <Bell className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  setSelectedSymbol(stock.symbol);
                                  setActivePage('predictor');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors flex items-center gap-1"
                              >
                                <span>Analyze</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>

                              <button
                                onClick={() => removeFromWatchlist(stock.symbol)}
                                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-500/20 hover:text-rose-400 text-neutral-400 transition-colors"
                                title="Remove from Watchlist"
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
            </>
          )}
        </>
      )}

      {/* TAB 2: Active Price Thresholds Management */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold">Active Alerts</span>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {activeAlertsCount}
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">Monitoring ticks</p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold">Triggered Breaches</span>
              <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                {triggeredAlertsCount}
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">Ready to re-arm</p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold">
                Desktop Notifications
              </span>
              <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                {browserNotificationPermission === 'granted' ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>Enabled</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Off</span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">Browser popup status</p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold">Ticker Velocity</span>
              <div className="text-2xl font-black text-blue-400 font-mono mt-1">
                {(tickerIntervalMs / 1000).toFixed(1)}s
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">Micro-tick interval</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {(['ALL', 'ACTIVE', 'TRIGGERED'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setAlertFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    alertFilter === f
                      ? 'bg-blue-600 text-white'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                  }`}
                >
                  {f === 'ALL' ? `All (${alerts.length})` : f === 'ACTIVE' ? `Active (${activeAlertsCount})` : `Triggered (${triggeredAlertsCount})`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {triggeredAlertsCount > 0 && (
                <button
                  onClick={clearTriggeredAlerts}
                  className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-xs font-semibold transition-colors"
                >
                  Clear Completed
                </button>
              )}
              <button
                onClick={() => handleOneClickSetTargets()}
                disabled={stocks.length === 0 || isApplyingBatch}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                  justApplied
                    ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                } disabled:opacity-50`}
                title="1-Click: Arm targets for all watchlist assets"
              >
                {isApplyingBatch ? (
                  <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : justApplied ? (
                  <CheckCheck className="w-3.5 h-3.5" />
                ) : (
                  <Target className="w-3.5 h-3.5" />
                )}
                <span>1-Click Arm All ({stocks.length})</span>
              </button>
              <button
                onClick={() => openAlertModal()}
                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Alert</span>
              </button>
            </div>
          </div>

          {/* Alerts List */}
          {filteredAlerts.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-10 text-center text-neutral-400 space-y-2">
              <Bell className="w-8 h-8 mx-auto text-neutral-600" />
              <h4 className="text-sm font-bold text-white">No Price Alerts in this Category</h4>
              <p className="text-xs text-neutral-400">
                Set price target thresholds above resistance or below support floors for stocks in your watchlist.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                <button
                  onClick={() => handleOneClickSetTargets()}
                  disabled={stocks.length === 0 || isApplyingBatch}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>1-Click Arm All Watchlist Targets ({stocks.length})</span>
                </button>
                <button
                  onClick={() => openAlertModal()}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-white text-xs font-semibold"
                >
                  Custom Target Alert
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredAlerts.map((alert) => {
                const live = livePrices[alert.symbol];
                const current = live?.price || 135.0;
                const isAbove = alert.condition === 'ABOVE';
                const isTriggered = alert.status === 'TRIGGERED';
                const dist = alert.targetPrice - current;
                const distPct = (dist / current) * 100;

                return (
                  <div
                    key={alert.id}
                    className={`bg-neutral-900 border rounded-2xl p-4 space-y-3 transition-all ${
                      isTriggered
                        ? 'border-amber-500/40 shadow-lg shadow-amber-500/5'
                        : 'border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-black text-white font-mono">
                            {alert.symbol}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isAbove
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {isAbove ? '▲ RISES ABOVE' : '▼ FALLS BELOW'}
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-400 truncate max-w-[200px]">
                          {alert.stockName}
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          alert.status === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : alert.status === 'TRIGGERED'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {alert.status}
                      </span>
                    </div>

                    {/* Price Comparison */}
                    <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-neutral-950 border border-neutral-850 font-mono text-xs">
                      <div>
                        <span className="text-[10px] text-neutral-500 uppercase font-sans">Target</span>
                        <div className="text-base font-bold text-white">
                          ${alert.targetPrice.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-500 uppercase font-sans">Current Live</span>
                        <div className="text-base font-bold text-neutral-200">
                          ${current.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {/* Proximity / Status Note */}
                    <div className="text-xs">
                      {isTriggered ? (
                        <div className="text-amber-400 font-semibold flex items-center gap-1.5 text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            Breached at ${alert.breachPrice?.toFixed(2) || current.toFixed(2)}{' '}
                            {alert.triggeredAt ? `(${new Date(alert.triggeredAt).toLocaleTimeString()})` : ''}
                          </span>
                        </div>
                      ) : (
                        <div className="text-neutral-400 text-[11px]">
                          Distance: <span className="font-mono font-semibold text-neutral-200">{Math.abs(distPct).toFixed(2)}%</span>{' '}
                          ({dist >= 0 ? '+' : ''}${dist.toFixed(2)})
                        </div>
                      )}

                      {alert.note && (
                        <div className="text-[11px] text-neutral-400 italic mt-1 truncate">
                          "{alert.note}"
                        </div>
                      )}
                    </div>

                    {/* Actions footer */}
                    <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between gap-2">
                      <button
                        onClick={() => triggerInstantAlertBreach(alert.id)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[11px] font-semibold transition-colors flex items-center gap-1"
                        title="Simulate immediate threshold breach"
                      >
                        <Zap className="w-3 h-3 text-amber-400" />
                        <span>Instant Breach</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {isTriggered && (
                          <button
                            onClick={() => rearmPriceAlert(alert.id)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white text-[11px] font-semibold transition-colors flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Re-Arm</span>
                          </button>
                        )}

                        <button
                          onClick={() => removePriceAlert(alert.id)}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete threshold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Breach History Log */}
      {activeTab === 'history' && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <span>Price Alert Breach Audit Log</span>
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Timestamped records of all price crossings and browser notification dispatches.
              </p>
            </div>

            {alertHistory.length > 0 && (
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem('nexora_alert_history');
                  } catch (e) {}
                  window.location.reload();
                }}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-xs font-semibold transition-colors"
              >
                Clear History
              </button>
            )}
          </div>

          {alertHistory.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 space-y-2">
              <CheckCircle className="w-8 h-8 mx-auto text-neutral-600" />
              <h4 className="text-sm font-bold text-white">No Price Threshold Breaches Yet</h4>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                When market prices cross your active alert levels, audit events will be logged here in real time.
              </p>
              <button
                onClick={() => triggerInstantAlertBreach()}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold mt-2"
              >
                Simulate Sample Breach
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
                  <tr>
                    <th className="p-3 font-sans">Timestamp</th>
                    <th className="p-3 font-sans">Security</th>
                    <th className="p-3 font-sans">Condition</th>
                    <th className="p-3">Target Threshold</th>
                    <th className="p-3">Breach Price</th>
                    <th className="p-3 font-sans">Desktop Alert</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {alertHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="p-3 text-neutral-400 font-sans text-[11px]">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td className="p-3 font-sans font-bold text-white">{item.symbol}</td>
                      <td className="p-3 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.condition === 'ABOVE'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {item.condition === 'ABOVE' ? '▲ Rises Above' : '▼ Falls Below'}
                        </span>
                      </td>
                      <td className="p-3 text-white font-bold">${item.targetPrice.toFixed(2)}</td>
                      <td className="p-3 text-amber-400 font-bold">${item.breachPrice.toFixed(2)}</td>
                      <td className="p-3 font-sans">
                        {item.browserNotificationSent ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-semibold">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Dispatched</span>
                          </span>
                        ) : (
                          <span className="text-neutral-500 text-[11px]">In-App Only</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Treemap Heatmap */}
      {activeTab === 'heatmap' && (
        <div className="space-y-4">
          <WatchlistTreemapHeatmap />
        </div>
      )}
    </div>
  );
};
