import React from 'react';
import { useApp, AppPage } from '../../context/AppContext';
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Bot,
  Layers,
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const { activePage, setActivePage } = useApp();

  const navItems: Array<{ id: AppPage; label: string; icon: React.ElementType; isAi?: boolean }> = [
    { id: 'dashboard', label: 'Terminal', icon: LayoutDashboard },
    { id: 'market', label: 'Markets', icon: TrendingUp },
    { id: 'options', label: 'Options', icon: Layers },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'analyst', label: 'AI Copilot', icon: Bot, isAi: true },
  ];

  return (
    <nav
      id="mobile-bottom-nav"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#07090E]/95 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom,0px)] select-none shadow-2xl"
    >
      {navItems.map((item) => {
        const isSelected = activePage === item.id;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            id={`mobile-nav-${item.id}`}
            onClick={() => setActivePage(item.id)}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all relative cursor-pointer ${
              isSelected
                ? item.isAi
                  ? 'text-purple-400'
                  : 'text-blue-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {isSelected && (
              <span
                className={`absolute top-0 w-8 h-1 rounded-full ${
                  item.isAi ? 'bg-purple-500 shadow-sm shadow-purple-400' : 'bg-blue-500 shadow-sm shadow-blue-400'
                }`}
              />
            )}
            <Icon
              className={`w-4 h-4 mb-0.5 transition-transform ${
                isSelected ? 'scale-110' : ''
              }`}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
