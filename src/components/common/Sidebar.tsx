import React from 'react';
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
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'market', label: 'Markets', icon: TrendingUp },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark, badge: watchlist.length > 0 ? watchlist.length : undefined },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'futures', label: 'Futures', icon: GitBranch },
    { id: 'options', label: 'Options', icon: Layers },
    { id: 'news', label: 'News', icon: Newspaper },
    { id: 'analyst', label: 'AI Assistant', icon: Bot, isAi: true, badge: '✦ AI' },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: activeAlertsCount > 0 ? activeAlertsCount : undefined },
    { id: 'technicals', label: 'Analytics', icon: LineChart },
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
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 z-50 h-screen bg-[#0D1117] border-r border-[#202833] flex flex-col justify-between transition-all duration-200 ease-in-out select-none
          ${collapsed ? 'w-18' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Top Header & Logo */}
        <div>
          <div className="h-16 flex items-center justify-between px-4 border-b border-[#202833]">
            <button
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 text-left focus:outline-hidden group"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3B82F6] to-[#6366F1] flex items-center justify-center text-white font-black text-sm shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                N
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-bold tracking-tight text-[#F5F7FA] text-base leading-none flex items-center gap-1.5">
                    NEXORA <span className="text-[10px] px-1 py-0.5 rounded bg-[#3B82F6]/20 text-[#3B82F6] font-mono font-semibold">AI</span>
                  </span>
                  <span className="text-[10px] text-[#667085] font-mono tracking-wider mt-0.5">TERMINAL v2.5</span>
                </div>
              )}
            </button>

            {/* Desktop collapse toggle */}
            <button
              id="sidebar-toggle-btn"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex w-6 h-6 items-center justify-center rounded-md text-[#667085] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Items List */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-190px)]">
            {navItems.map((item) => {
              const isSelected = activePage === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative group
                    ${
                      isSelected
                        ? 'bg-[#3B82F6]/10 text-[#F5F7FA]'
                        : 'text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27]'
                    }
                  `}
                >
                  {/* Left Active Indicator */}
                  {isSelected && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#3B82F6] shadow-sm shadow-blue-500/50" />
                  )}

                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isSelected
                        ? item.isAi
                          ? 'text-[#8B5CF6]'
                          : 'text-[#3B82F6]'
                        : item.isAi
                        ? 'text-[#8B5CF6]/80 group-hover:text-[#8B5CF6]'
                        : 'text-[#9AA4B2] group-hover:text-[#F5F7FA]'
                    }`}
                  />

                  {!collapsed && (
                    <span className="flex-1 text-left truncate">{item.label}</span>
                  )}

                  {!collapsed && item.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold ${
                        item.isAi
                          ? 'bg-gradient-to-r from-[#6366F1]/20 to-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30'
                          : isSelected
                          ? 'bg-[#3B82F6]/20 text-[#3B82F6]'
                          : 'bg-[#202833] text-[#9AA4B2]'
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
        <div className="p-3 border-t border-[#202833] bg-[#0A0D14]">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" title="Market Connected" />
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" title="WebSocket Connected" />
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" title="AI Connected" />
            </div>
          ) : (
            <div className="space-y-1.5 px-2 py-1 text-[11px] font-mono text-[#9AA4B2]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#9AA4B2]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                  Market Data
                </span>
                <span className="text-[#22C55E] text-[10px] font-semibold">CONNECTED</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#9AA4B2]">
                  <span className={`w-1.5 h-1.5 rounded-full ${sseStatus === 'connected' ? 'bg-[#3B82F6]' : 'bg-[#F59E0B]'}`} />
                  WebSocket (SSE)
                </span>
                <span className="text-[#3B82F6] text-[10px] font-semibold">
                  {sseStatus === 'connected' ? 'ONLINE' : 'CONNECTING'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#9AA4B2]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
                  AI Engine
                </span>
                <span className="text-[#8B5CF6] text-[10px] font-semibold">LPU 70B</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
