import React from 'react';
import { motion } from 'motion/react';
import { useApp, AppPage } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import {
  LayoutDashboard,
  TrendingUp,
  Bookmark,
  Briefcase,
  GitBranch,
  Layers,
  Newspaper,
  Bot,
  Bell,
  LineChart,
  ChevronLeft,
  ChevronRight,
  Zap,
  Sparkles,
  SlidersHorizontal,
  Sliders,
  Globe2,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: React.ElementType;
  badge?: string | number;
  isAi?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { activePage, setActivePage, watchlist, alerts } = useApp();
  const { status: sseStatus } = useRealtimeMarket();

  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Terminal', icon: LayoutDashboard },
    { id: 'market', label: 'Markets', icon: TrendingUp },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark, badge: watchlist.length > 0 ? watchlist.length : undefined },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'options', label: 'Options F&O', icon: Layers, badge: 'GREEKS' },
    { id: 'futures', label: 'Futures', icon: GitBranch },
    { id: 'screener', label: 'Screener', icon: SlidersHorizontal },
    { id: 'technicals', label: 'Analytics', icon: LineChart },
    { id: 'analyst', label: 'AI Copilot', icon: Bot, isAi: true, badge: '✦ AI' },
    { id: 'news', label: 'News & Macro', icon: Newspaper },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: activeAlertsCount > 0 ? activeAlertsCount : undefined },
  ];

  const handleNavClick = (pageId: AppPage) => {
    setActivePage(pageId);
    if (mobileOpen) {
      setMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile backdrop overlay */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Sidebar Shell */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 z-50 h-screen bg-[#07090E]/95 border-r border-white/[0.08] flex flex-col justify-between transition-all duration-200 ease-in-out select-none backdrop-blur-xl
          ${collapsed ? 'w-18' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Top Header & Brand Logo */}
        <div>
          <div className="h-14 flex items-center justify-between px-4 border-b border-white/[0.08]">
            <button
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 text-left focus:outline-none group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 flex items-center justify-center text-white font-black text-sm shadow-md shadow-blue-500/30 group-hover:scale-105 transition-transform">
                N
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-extrabold tracking-tight text-white text-base leading-none flex items-center gap-1.5">
                    NEXORA <span className="text-[10px] px-1 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono font-bold">AI</span>
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono tracking-wider mt-0.5">INSTITUTIONAL v3.4</span>
                </div>
              )}
            </button>

            {/* Desktop collapse toggle */}
            <button
              id="sidebar-toggle-btn"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex w-7 h-7 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Items List */}
          <nav className="p-2.5 space-y-1 overflow-y-auto max-h-[calc(100vh-170px)]">
            {navItems.map((item) => {
              const isSelected = activePage === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 relative group cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/15 text-white border border-blue-500/30 shadow-sm shadow-blue-500/10'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {/* Left Active Glow Indicator */}
                  {isSelected && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-blue-500 shadow-sm shadow-blue-400" />
                  )}

                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-105 ${
                      isSelected
                        ? item.isAi
                          ? 'text-purple-400'
                          : 'text-blue-400'
                        : item.isAi
                        ? 'text-purple-400/80 group-hover:text-purple-300'
                        : 'text-slate-400 group-hover:text-white'
                    }`}
                  />

                  {!collapsed && (
                    <span className="flex-1 text-left truncate tracking-wide">{item.label}</span>
                  )}

                  {!collapsed && item.badge && (
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold tracking-wider ${
                        item.isAi
                          ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-purple-300 border border-purple-500/30'
                          : isSelected
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-white/[0.06] text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Live System Telemetry Status */}
        <div className="p-3 border-t border-white/[0.08] bg-[#05070B]/80">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="L2 Feed Connected" />
              <span className="w-2 h-2 rounded-full bg-blue-500" title="WebSocket Live" />
              <span className="w-2 h-2 rounded-full bg-purple-500" title="Neural Models Online" />
            </div>
          ) : (
            <div className="space-y-1.5 px-2 py-1 text-[11px] font-mono text-slate-400">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Market Feed
                </span>
                <span className="text-emerald-400 text-[10px] font-bold">100ms LIVE</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className={`w-1.5 h-1.5 rounded-full ${sseStatus === 'connected' ? 'bg-blue-400' : 'bg-amber-400'}`} />
                  Stream Engine
                </span>
                <span className="text-blue-400 text-[10px] font-bold">
                  {sseStatus === 'connected' ? 'ONLINE' : 'ACTIVE'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                  AI Quant LPU
                </span>
                <span className="text-purple-400 text-[10px] font-bold">GROQ 70B</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
