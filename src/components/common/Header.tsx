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
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { page: AppPage; label: string; icon: React.ReactNode }[] = [
    { page: 'landing', label: 'Home', icon: <Sparkles className="w-4 h-4" /> },
    { page: 'dashboard', label: 'Dashboard', icon: <Layers className="w-4 h-4" /> },
    { page: 'predictor', label: 'AI Predictor', icon: <Brain className="w-4 h-4" /> },
    { page: 'market', label: 'Market', icon: <Activity className="w-4 h-4" /> },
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
