import React from 'react';
import { useApp, AppPage } from '../../context/AppContext';
import {
  LayoutDashboard,
  TrendingUp,
  Bookmark,
  Briefcase,
  Bot,
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const { activePage, setActivePage } = useApp();

  const navItems: Array<{ id: AppPage; label: string; icon: React.ElementType; isAi?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'market', label: 'Markets', icon: TrendingUp },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'analyst', label: 'AI', icon: Bot, isAi: true },
  ];

  return (
    <nav
      id="mobile-bottom-nav"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-sidebar/95 backdrop-blur-md border-t border-hairline flex items-center justify-around px-2 select-none"
    >
      {navItems.map((item) => {
        const isSelected = activePage === item.id;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            id={`mobile-nav-${item.id}`}
            onClick={() => setActivePage(item.id)}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition-colors relative cursor-pointer
              ${
                isSelected
                  ? item.isAi
                    ? 'text-ai'
                    : 'text-accent'
                  : 'text-ink-secondary hover:text-ink'
              }
            `}
          >
            {isSelected && (
              <span
                className={`absolute top-0 w-8 h-0.5 rounded-full ${
                  item.isAi ? 'bg-ai' : 'bg-accent'
                }`}
              />
            )}
            <Icon
              className={`w-4 h-4 mb-0.5 ${
                isSelected
                  ? item.isAi
                    ? 'text-ai'
                    : 'text-accent'
                  : 'text-ink-secondary'
              }`}
            />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
