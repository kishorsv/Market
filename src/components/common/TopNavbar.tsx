import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import { NotificationsPanel } from '../notifications/NotificationsPanel';
import { SettingsModal } from '../settings/SettingsModal';
import {
  Search,
  Bell,
  Sliders,
  Settings,
  Menu,
  Clock,
  User,
  ExternalLink,
  ChevronDown,
  Sparkles,
  Layers,
  Terminal,
} from 'lucide-react';

interface TopNavbarProps {
  onToggleMobileMenu: () => void;
  collapsed: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleMobileMenu, collapsed }) => {
  const { setIsSearchOpen, isDayTrader, toggleDayTraderMode, toggleTheme, setActivePage } = useApp();
  const { unreadCount, liveQuotes } = useRealtimeMarket();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header
        id="top-navbar"
        className={`sticky top-0 z-30 h-14 bg-[#07090E]/90 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between transition-all duration-200 select-none
          ${collapsed ? 'lg:pl-22' : 'lg:pl-68'}
        `}
      >
        {/* Left: Mobile Menu Button & Global Search Trigger */}
        <div className="flex items-center gap-3">
          <button
            id="mobile-menu-btn"
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Open Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Global Search Bar (⌘ / Ctrl + K) */}
          <button
            id="global-search-btn"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#10141E]/90 hover:bg-[#151B28] border border-white/[0.08] hover:border-blue-500/40 text-slate-400 hover:text-white text-xs transition-all w-48 sm:w-72 justify-between cursor-pointer group shadow-inner"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 transition-colors" />
              <span className="truncate">Search equities, indices, F&O...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/40 border border-white/[0.08] text-[10px] font-mono text-slate-400">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Center/Right: Session Status Pill, Notifications, Settings, Profile */}
        <div className="flex items-center gap-2 sm:gap-3.5">
          {/* Market Session Pill */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-[#10141E] border border-white/[0.08] text-[11px] font-mono shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-400">NSE / BSE:</span>
            <span className="text-white font-semibold">REGULAR</span>
            <span className="text-slate-600 text-[10px]">|</span>
            <span className="text-emerald-400 font-bold">NIFTY 24,852.15</span>
          </div>

          {/* Quick Landing View Shortcut */}
          <button
            onClick={() => setActivePage('landing')}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-400 hover:text-white text-xs hover:bg-white/[0.05] transition-colors cursor-pointer"
            title="Overview & Architecture Flow"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium text-[11px]">Overview</span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notificationsRef}>
            <button
              id="notifications-bell-btn"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Alerts & System Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500 ring-2 ring-[#07090E]" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#0F1420] border border-white/[0.1] shadow-2xl z-50 overflow-hidden backdrop-blur-2xl">
                <NotificationsPanel onClose={() => setNotificationsOpen(false)} />
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            id="top-settings-btn"
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Terminal Preferences"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              id="profile-menu-btn"
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center gap-2 p-1 pl-2 rounded-xl bg-[#10141E] hover:bg-[#151B28] border border-white/[0.08] hover:border-white/20 transition-all cursor-pointer group"
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-blue-500/30">
                T
              </div>
              <span className="text-xs font-semibold text-white hidden sm:inline">Trader</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#0F1420] border border-white/[0.1] p-1.5 shadow-2xl z-50 font-sans text-xs backdrop-blur-2xl">
                <div className="px-3 py-2.5 border-b border-white/[0.08] mb-1">
                  <p className="font-bold text-white">Institutional Alpha Account</p>
                  <p className="text-[10px] text-slate-400 truncate font-mono mt-0.5">trader@nexora.ai</p>
                </div>
                <button
                  onClick={() => {
                    if (typeof toggleDayTraderMode === 'function') {
                      toggleDayTraderMode();
                    } else if (typeof toggleTheme === 'function') {
                      toggleTheme();
                    }
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors text-left cursor-pointer"
                >
                  <span>Day-Trader Mode</span>
                  <span className="text-[10px] font-mono text-blue-400 font-bold">{isDayTrader ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  onClick={() => {
                    setSettingsOpen(true);
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors text-left cursor-pointer"
                >
                  <span>Trading Preferences</span>
                  <Sliders className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {settingsOpen && <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />}
    </>
  );
};

export default TopNavbar;
