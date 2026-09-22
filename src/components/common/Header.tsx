import React, { useState, useEffect, useRef } from 'react';
import { useApp, AppPage } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import { NotificationsPanel } from '../notifications/NotificationsPanel';
import { SettingsModal } from '../settings/SettingsModal';
import { MarketLiveStatusBar } from './MarketLiveStatusBar';
import {
  TrendingUp,
  TrendingDown,
  Search,
  Activity,
  Layers,
  Bookmark,
  Briefcase,
  Bell,
  Sliders,
  Settings,
  Menu,
  X,
  ChevronDown,
  BarChart3,
  Cpu,
  SlidersHorizontal,
  FileText,
  Zap,
  Radio,
  Sparkles,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    activePage,
    setActivePage,
    setSelectedSymbol,
    setIsSearchOpen,
    watchlist,
    alerts,
    paperPortfolio,
    openTradeModal,
  } = useApp();

  const {
    status: sseStatus,
    latencyMs,
    liveQuotes,
    unreadCount,
  } = useRealtimeMarket();

  // Safeguard liveQuotes if it is an object Record<string, RealtimeQuote> or array
  const quoteList = Array.isArray(liveQuotes)
    ? liveQuotes
    : (liveQuotes && typeof liveQuotes === 'object')
    ? Object.values(liveQuotes)
    : [];

  const defaultTickerList = [
    { symbol: 'NVDA', price: 138.25, changePercent: 2.56 },
    { symbol: 'AAPL', price: 232.10, changePercent: 0.80 },
    { symbol: 'MSFT', price: 448.50, changePercent: -0.27 },
    { symbol: 'BTC', price: 68450.00, changePercent: 2.12 },
    { symbol: 'TSLA', price: 254.20, changePercent: 3.37 },
    { symbol: 'AMZN', price: 188.60, changePercent: 0.64 },
    { symbol: 'GOOGL', price: 179.40, changePercent: -0.45 },
  ];

  const displayQuotes = quoteList.length > 0 ? quoteList.slice(0, 8) : defaultTickerList;

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analyticsMenuOpen, setAnalyticsMenuOpen] = useState(false);
  const analyticsMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (analyticsMenuRef.current && !analyticsMenuRef.current.contains(e.target as Node)) {
        setAnalyticsMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global Ctrl/Cmd + K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsSearchOpen]);

  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;

  const isAnalyticsActive = ['technicals', 'models', 'backtest', 'compare'].includes(activePage);

  return (
    <>
      <MarketLiveStatusBar />
      <header className="sticky top-0 z-40 bg-[#090b10]/95 backdrop-blur-md border-b border-[#1c202d] text-neutral-100 transition-colors duration-200">
        {/* Real-time Top Ticker Ribbon */}
        <div className="bg-[#0e1017] border-b border-[#181c27] px-4 py-1 text-[11px] font-mono text-neutral-400 overflow-x-auto scrollbar-none flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 whitespace-nowrap overflow-x-auto scrollbar-none py-0.5">
            {/* Live SSE status indicator */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#141823] border border-[#202535]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sseStatus === 'connected'
                    ? 'bg-emerald-400 animate-pulse'
                    : sseStatus === 'reconnecting'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-[10px] uppercase font-bold text-neutral-300">
                {sseStatus === 'connected' ? 'NYSE/NASDAQ LIVE' : 'CONNECTING'}
              </span>
              <span className="text-[9px] text-neutral-500">• {latencyMs}ms</span>
            </div>

            {/* Live streaming quotes */}
            {displayQuotes.map((q) => {
              const price = typeof q?.price === 'number' ? q.price : Number(q?.price || 0);
              const chg = typeof q?.changePercent === 'number' ? q.changePercent : Number(q?.changePercent || 0);
              const isPos = chg >= 0;
              return (
                <div
                  key={q.symbol}
                  className="flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors"
                  onClick={() => {
                    setSelectedSymbol(q.symbol);
                    setActivePage('predictor');
                  }}
                >
                  <span className="font-bold text-neutral-200">{q.symbol}</span>
                  <span className="text-neutral-300 font-tabular">${price.toFixed(2)}</span>
                  <span
                    className={`font-semibold flex items-center text-[10px] ${
                      isPos ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isPos ? '+' : ''}
                    {chg.toFixed(2)}%
                  </span>
                </div>
              );
            })}
          </div>

          {/* Quick Paper Balance */}
          <div className="hidden lg:flex items-center gap-2 whitespace-nowrap text-[11px] font-tabular">
            <span className="text-neutral-500">Portfolio Cash:</span>
            <span className="font-bold text-emerald-400 font-mono">
              ${(paperPortfolio.cashBalance || 100000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
        </div>

        {/* Primary Desktop Navigation Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActivePage('dashboard')}
              className="flex items-center gap-2.5 group text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
                N
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-sm tracking-wider text-white">NEXORA</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    TERMINAL
                  </span>
                </div>
                <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">
                  Market Intelligence
                </span>
              </div>
            </button>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setActivePage('dashboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
                  activePage === 'dashboard'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                Dashboard
              </button>

              <button
                onClick={() => setActivePage('market')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activePage === 'market'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                Markets
              </button>

              <button
                id="nav-options-btn"
                onClick={() => setActivePage('options')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activePage === 'options'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                <span>Options F&O</span>
                <span className="px-1 py-0.2 text-[9px] font-extrabold rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  GREEKS
                </span>
              </button>

              <button
                id="nav-futures-btn"
                onClick={() => setActivePage('futures')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activePage === 'futures'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                Futures
              </button>

              <button
                id="nav-screener-btn"
                onClick={() => setActivePage('screener')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activePage === 'screener'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                Screener
              </button>

              <button
                onClick={() => setActivePage('watchlist')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activePage === 'watchlist'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                <span>Watchlist</span>
                {watchlist.length > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-neutral-800 text-neutral-300">
                    {watchlist.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActivePage('portfolio')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activePage === 'portfolio'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                Portfolio
              </button>

              <button
                onClick={() => setActivePage('alerts')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activePage === 'alerts'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                <span>Alerts</span>
                {activeAlertsCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                )}
              </button>

              <button
                onClick={() => setActivePage('reports')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activePage === 'reports' || activePage === 'news'
                    ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                }`}
              >
                News
              </button>

              {/* Analytics Submenu */}
              <div className="relative" ref={analyticsMenuRef}>
                <button
                  onClick={() => setAnalyticsMenuOpen(!analyticsMenuOpen)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                    isAnalyticsActive
                      ? 'bg-[#181c2a] text-blue-400 border border-blue-500/30'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#131622]'
                  }`}
                >
                  <span>Analytics</span>
                  <ChevronDown className="w-3 h-3 text-neutral-500" />
                </button>

                {analyticsMenuOpen && (
                  <div className="absolute left-0 mt-1.5 w-44 bg-[#121520] border border-[#242838] rounded-xl shadow-2xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <button
                      onClick={() => {
                        setActivePage('technicals');
                        setAnalyticsMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-neutral-300 hover:text-white hover:bg-[#181c2b] flex items-center gap-2"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Technical Studio</span>
                    </button>
                    <button
                      onClick={() => {
                        setActivePage('models');
                        setAnalyticsMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-neutral-300 hover:text-white hover:bg-[#181c2b] flex items-center gap-2"
                    >
                      <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Model Lab (ML)</span>
                    </button>
                    <button
                      onClick={() => {
                        setActivePage('backtest');
                        setAnalyticsMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-neutral-300 hover:text-white hover:bg-[#181c2b] flex items-center gap-2"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Backtesting</span>
                    </button>
                    <button
                      onClick={() => {
                        setActivePage('compare');
                        setAnalyticsMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-neutral-300 hover:text-white hover:bg-[#181c2b] flex items-center gap-2"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                      <span>Stock Comparison</span>
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right Action Tools */}
          <div className="flex items-center gap-2.5">
            {/* Global Search Button with Ctrl+K shortcut */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131622] hover:bg-[#171b29] border border-[#232738] text-neutral-400 hover:text-neutral-200 transition-colors text-xs"
              title="Global Search (Ctrl + K / ⌘ + K)"
            >
              <Search className="w-3.5 h-3.5 text-neutral-400" />
              <span className="hidden sm:inline">Search markets, assets...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-neutral-800 text-neutral-400 rounded border border-neutral-700">
                ⌘K
              </kbd>
            </button>

            {/* Notifications Bell */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 rounded-xl bg-[#131622] hover:bg-[#171b29] border border-[#232738] text-neutral-400 hover:text-white transition-colors relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                )}
              </button>

              <NotificationsPanel
                isOpen={notificationsOpen}
                onClose={() => setNotificationsOpen(false)}
              />
            </div>

            {/* Settings & Profile Trigger */}
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl bg-[#131622] hover:bg-[#171b29] border border-[#232738] text-neutral-400 hover:text-white transition-colors"
              title="Terminal Settings & Profile"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Mobile Dedicated Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0c0e15]/95 backdrop-blur-md border-t border-[#1e2332] px-2 py-1.5 flex items-center justify-around">
        <button
          onClick={() => setActivePage('dashboard')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold transition-colors ${
            activePage === 'dashboard' ? 'text-blue-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          onClick={() => setActivePage('market')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold transition-colors ${
            activePage === 'market' ? 'text-blue-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Markets</span>
        </button>

        <button
          onClick={() => setActivePage('watchlist')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold transition-colors relative ${
            activePage === 'watchlist' ? 'text-blue-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>Watchlist</span>
          {watchlist.length > 0 && (
            <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-blue-500" />
          )}
        </button>

        <button
          onClick={() => setActivePage('portfolio')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold transition-colors ${
            activePage === 'portfolio' ? 'text-blue-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Portfolio</span>
        </button>

        <button
          onClick={() => setActivePage('alerts')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold transition-colors relative ${
            activePage === 'alerts' ? 'text-blue-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Alerts</span>
          {activeAlertsCount > 0 && (
            <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-amber-400" />
          )}
        </button>
      </nav>
    </>
  );
};
