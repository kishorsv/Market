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
  SlidersHorizontal,
  Cpu,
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
  count?: number;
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
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark, count: watchlist.length > 0 ? watchlist.length : undefined },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'futures', label: 'Futures', icon: GitBranch },
    { id: 'options', label: 'Options', icon: Layers },
    { id: 'technicals', label: 'Analytics', icon: LineChart },
    { id: 'backtest', label: 'Backtest Lab', icon: SlidersHorizontal },
    { id: 'models', label: 'Model Arena', icon: Cpu },
    { id: 'news', label: 'Reports', icon: Newspaper },
    { id: 'analyst', label: 'AI Assistant', icon: Bot, isAi: true },
    { id: 'alerts', label: 'Alerts', icon: Bell, count: activeAlertsCount > 0 ? activeAlertsCount : undefined },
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
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 z-50 h-screen bg-sidebar border-r border-hairline flex flex-col justify-between transition-all duration-200 ease-in-out select-none
          ${collapsed ? 'w-18' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Top Header & Brand Mark */}
        <div>
          <div className="h-16 flex items-center justify-between px-4 border-b border-hairline">
            <button
              onClick={() => handleNavClick('landing')}
              className="flex items-center gap-3 text-left focus:outline-hidden group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-accent text-accent-contrast flex items-center justify-center font-extrabold text-sm tracking-tight transition-transform duration-150 group-hover:scale-105 shrink-0">
                N
              </div>
              {!collapsed && (
                <span className="font-display font-bold tracking-tight text-ink text-base whitespace-nowrap">
                  Nexora
                </span>
              )}
            </button>

            {/* Desktop collapse toggle */}
            <button
              id="sidebar-toggle-btn"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex w-7 h-7 items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Items List */}
          <nav className="p-3 space-y-0.5 overflow-y-auto max-h-[calc(100vh-140px)]">
            {navItems.map((item) => {
              const isSelected = activePage === item.id || (item.id === 'dashboard' && activePage === 'predictor');
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 relative group cursor-pointer whitespace-nowrap
                    ${
                      isSelected
                        ? item.isAi
                          ? 'bg-ai/12 text-ink font-semibold'
                          : 'bg-accent/12 text-ink font-semibold'
                        : 'text-ink-secondary hover:text-ink hover:bg-elevated'
                    }
                  `}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isSelected
                        ? item.isAi
                          ? 'text-ai'
                          : 'text-accent'
                        : item.isAi
                        ? 'text-ai/80 group-hover:text-ai'
                        : 'text-ink-muted group-hover:text-ink'
                    }`}
                  />

                  {!collapsed && (
                    <span className="flex-1 text-left truncate">{item.label}</span>
                  )}

                  {!collapsed && item.count !== undefined && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isSelected ? 'text-accent font-semibold' : 'text-ink-muted'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Live Feed Status (Real SSE Connection Only) */}
        <div className="px-4 py-3 border-t border-hairline bg-inset">
          {collapsed ? (
            <div className="flex justify-center py-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  sseStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={sseStatus === 'connected' ? 'Market stream connected' : 'Connecting to market stream'}
              />
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span className="flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    sseStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span>Market Stream</span>
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                {sseStatus === 'connected' ? 'Connected' : 'Connecting'}
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
