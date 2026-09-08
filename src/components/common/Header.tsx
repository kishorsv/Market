import React, { useState } from 'react';
import { useApp, AppPage } from '../../context/AppContext';
import {
  TrendingUp,
  Search,
  SlidersHorizontal,
  Brain,
  Activity,
  BarChart3,
  Layers,
  Sparkles,
  FileText,
  Bookmark,
  Sun,
  Moon,
  Info,
  Menu,
  X,
  Bell,
  Cpu,
  ShieldCheck,
  Zap,
  Briefcase,
  ShoppingBag,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    activePage,
    setActivePage,
    setIsSearchOpen,
    demoMode,
    setDemoMode,
    theme,
    toggleTheme,
    selectedStock,
    watchlist,
    alerts,
    alertHistory,
    livePrices,
    browserNotificationPermission,
    requestNotificationPermission,
    openAlertModal,
    triggerInstantAlertBreach,
    rearmPriceAlert,
    paperPortfolio,
    openTradeModal,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsDropdownOpen, setAlertsDropdownOpen] = useState(false);

  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;
  const triggeredAlertsCount = alerts.filter((a) => a.status === 'TRIGGERED').length;

  const navItems: { page: AppPage; label: string; icon: React.ReactNode }[] = [
    { page: 'landing', label: 'Home', icon: <Sparkles className="w-4 h-4" /> },
    { page: 'dashboard', label: 'Dashboard', icon: <Layers className="w-4 h-4" /> },
    { page: 'predictor', label: 'AI Predictor', icon: <Brain className="w-4 h-4" /> },
    { page: 'market', label: 'Market', icon: <Activity className="w-4 h-4" /> },
    { page: 'marketplace', label: 'Store', icon: <ShoppingBag className="w-4 h-4" /> },
    { page: 'technicals', label: 'Technicals', icon: <BarChart3 className="w-4 h-4" /> },
    { page: 'models', label: 'Model Center', icon: <Cpu className="w-4 h-4" /> },
    { page: 'backtest', label: 'Backtesting', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { page: 'compare', label: 'Compare', icon: <TrendingUp className="w-4 h-4" /> },
    { page: 'watchlist', label: `Watchlist (${watchlist.length})`, icon: <Bookmark className="w-4 h-4" /> },
    { page: 'analyst', label: 'AI Analyst', icon: <Zap className="w-4 h-4" /> },
    { page: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4" /> },
    { page: 'about', label: 'Methodology', icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-neutral-950/85 border-b border-neutral-800 text-neutral-100 transition-colors duration-200">
      {/* Top Real-time Market Ticker Ribbon */}
      <div className="bg-neutral-900/90 border-b border-neutral-800/80 px-4 py-1 text-xs text-neutral-400 overflow-x-auto scrollbar-none flex items-center justify-between">
        <div className="flex items-center gap-6 whitespace-nowrap animate-marquee">
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-neutral-300 font-semibold">MARKET STATUS:</span>
            <span className="text-emerald-400">OPEN (AI INTELLIGENCE ONLINE)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-neutral-300">S&P 500</span>
            <span className="text-neutral-100 font-mono">5,626.02</span>
            <span className="text-emerald-400 font-mono">+0.51%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-neutral-300">NASDAQ</span>
            <span className="text-neutral-100 font-mono">17,754.82</span>
            <span className="text-emerald-400 font-mono">+0.82%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-neutral-300">NVDA</span>
            <span className="text-neutral-100 font-mono">$132.85</span>
            <span className="text-emerald-400 font-mono">+3.47%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-neutral-300">NIFTY 50</span>
            <span className="text-neutral-100 font-mono">25,052.35</span>
            <span className="text-emerald-400 font-mono">+0.75%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-neutral-300">CBOE VIX</span>
            <span className="text-neutral-100 font-mono">15.24</span>
            <span className="text-emerald-400 font-mono">-4.27%</span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-3 pl-4 border-l border-neutral-800">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            Walk-Forward Validated Models
          </span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo & Tagline */}
        <div
          id="nav-brand"
          className="flex items-center gap-3 cursor-pointer group select-none"
          onClick={() => setActivePage('landing')}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 p-0.5 shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-all duration-300">
            <div className="w-full h-full bg-neutral-950 rounded-[10px] flex items-center justify-center">
              <Brain className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-wider text-white bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
                NEXORA
              </span>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                AI
              </span>
            </div>
            <p className="text-[10px] text-neutral-400 tracking-tight hidden sm:block">
              See the Market. Understand the Signal.
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-1 bg-neutral-900/60 p-1 rounded-xl border border-neutral-800/80">
          {navItems.map((item) => {
            const isActive = activePage === item.page;
            return (
              <button
                key={item.page}
                id={`nav-${item.page}`}
                onClick={() => setActivePage(item.page)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                    : 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          {/* Quick Global Search Button (Cmd+K) */}
          <button
            id="global-search-btn"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700/70 hover:border-blue-500/60 text-neutral-300 hover:text-white text-xs transition-all shadow-inner group"
            title="Search Stocks (Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-neutral-400 group-hover:text-blue-400 transition-colors" />
            <span className="hidden sm:inline font-mono">
              {selectedStock ? selectedStock.symbol : 'Search...'}
            </span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-neutral-800 text-neutral-400 rounded border border-neutral-700">
              ⌘K
            </kbd>
          </button>

          {/* Paper Portfolio Quick Status Button */}
          <button
            id="header-paper-portfolio-btn"
            onClick={() => {
              setActivePage('dashboard');
            }}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300 transition-colors shadow-sm"
            title="Paper Trading Portfolio Desk"
          >
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-[10px] text-neutral-400 uppercase font-sans">Sim:</span>
              <span className="font-bold text-white">
                ${(paperPortfolio?.cashBalance ?? 100000).toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </button>

          {/* Demo Mode Toggle with Clear Disclaimer Label */}
          <button
            id="demo-mode-toggle"
            onClick={() => setDemoMode(!demoMode)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              demoMode
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20'
            }`}
            title="Toggle between Bundled Demo Data and Custom Provider"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${demoMode ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
            <span className="hidden md:inline font-semibold">
              {demoMode ? 'DEMO DATA' : 'LIVE PROVIDER'}
            </span>
          </button>

          {/* Real-time Price Alerts Bell & Dropdown */}
          <div className="relative">
            <button
              id="header-alerts-btn"
              onClick={() => setAlertsDropdownOpen(!alertsDropdownOpen)}
              className={`relative p-2 rounded-lg border transition-all ${
                alertsDropdownOpen
                  ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                  : triggeredAlertsCount > 0
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
              title="Real-time Price Alerts"
            >
              <Bell className="w-4 h-4" />
              {triggeredAlertsCount > 0 ? (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-neutral-950 font-bold text-[10px] flex items-center justify-center animate-pulse">
                  {triggeredAlertsCount}
                </span>
              ) : activeAlertsCount > 0 ? (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-neutral-950" />
              ) : null}
            </button>

            {/* Alert Quick Dropdown Menu */}
            {alertsDropdownOpen && (
              <div
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in-50 zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-bold text-white">Price Alerts</span>
                    <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-mono">
                      {activeAlertsCount} Active
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setAlertsDropdownOpen(false);
                        openAlertModal();
                      }}
                      className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 px-2 py-0.5 rounded hover:bg-blue-500/10 transition-colors"
                    >
                      + New
                    </button>
                    <button
                      onClick={() => setAlertsDropdownOpen(false)}
                      className="text-neutral-500 hover:text-white p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Notification Status Banner */}
                <div className="my-2.5 p-2 rounded-xl bg-neutral-950 border border-neutral-850 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        browserNotificationPermission === 'granted'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    />
                    <span className="text-neutral-300">
                      {browserNotificationPermission === 'granted'
                        ? 'Desktop Alerts: On'
                        : 'Desktop Alerts: Off'}
                    </span>
                  </div>
                  {browserNotificationPermission !== 'granted' && (
                    <button
                      onClick={requestNotificationPermission}
                      className="px-2 py-0.5 rounded bg-blue-600 text-white font-semibold text-[10px]"
                    >
                      Enable
                    </button>
                  )}
                </div>

                {/* Alerts List */}
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {alerts.length === 0 ? (
                    <div className="py-6 text-center text-neutral-500 text-xs">
                      No price thresholds active.
                      <div className="mt-1">
                        <button
                          onClick={() => {
                            setAlertsDropdownOpen(false);
                            openAlertModal();
                          }}
                          className="text-blue-400 hover:underline text-xs"
                        >
                          Set your first target
                        </button>
                      </div>
                    </div>
                  ) : (
                    alerts.slice(0, 5).map((a) => {
                      const live = livePrices[a.symbol];
                      const current = live?.price || 135;
                      const isTriggered = a.status === 'TRIGGERED';

                      return (
                        <div
                          key={a.id}
                          className="p-2 rounded-xl bg-neutral-950 border border-neutral-850 flex items-center justify-between text-xs font-mono"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 font-sans font-bold text-white">
                              <span>{a.symbol}</span>
                              <span
                                className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                                  a.condition === 'ABOVE'
                                    ? 'text-emerald-400 bg-emerald-500/10'
                                    : 'text-rose-400 bg-rose-500/10'
                                }`}
                              >
                                {a.condition === 'ABOVE' ? '▲ ≥' : '▼ ≤'} ${a.targetPrice.toFixed(2)}
                              </span>
                            </div>
                            <div className="text-[10px] text-neutral-400 font-sans mt-0.5">
                              Live: ${current.toFixed(2)}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isTriggered ? (
                              <button
                                onClick={() => rearmPriceAlert(a.id)}
                                className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-sans font-semibold"
                              >
                                Re-Arm
                              </button>
                            ) : (
                              <span className="text-[10px] text-emerald-400 font-sans font-semibold">
                                Monitoring
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer */}
                <div className="mt-3 pt-2.5 border-t border-neutral-800 flex items-center justify-between text-xs">
                  <button
                    onClick={() => {
                      triggerInstantAlertBreach();
                      setAlertsDropdownOpen(false);
                    }}
                    className="text-amber-400 hover:text-amber-300 text-[11px] font-medium flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" />
                    <span>Instant Breach Test</span>
                  </button>

                  <button
                    onClick={() => {
                      setAlertsDropdownOpen(false);
                      setActivePage('watchlist');
                    }}
                    className="text-blue-400 hover:text-blue-300 text-[11px] font-semibold"
                  >
                    Manage Watchlist &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            id="theme-toggle-btn"
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 border border-neutral-800 transition-colors"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-400" />}
          </button>

          {/* Mobile Menu Button */}
          <button
            id="mobile-nav-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg bg-neutral-900 text-neutral-300 border border-neutral-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-neutral-950 border-b border-neutral-800 px-4 pt-2 pb-6 space-y-1 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-2 gap-1.5 mb-3">
            {navItems.map((item) => {
              const isActive = activePage === item.page;
              return (
                <button
                  key={item.page}
                  onClick={() => {
                    setActivePage(item.page);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-neutral-300 bg-neutral-900/60 hover:bg-neutral-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
