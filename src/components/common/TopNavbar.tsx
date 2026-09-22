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
} from 'lucide-react';

interface TopNavbarProps {
  onToggleMobileMenu: () => void;
  collapsed: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleMobileMenu, collapsed }) => {
  const { setIsSearchOpen, isDayTrader, toggleDayTraderMode, toggleTheme } = useApp();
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
        className={`sticky top-0 z-30 h-14 bg-[#080A0F]/90 backdrop-blur-md border-b border-[#202833] px-4 sm:px-6 flex items-center justify-between transition-all duration-200
          ${collapsed ? 'lg:pl-22' : 'lg:pl-68'}
        `}
      >
        {/* Left: Mobile Menu Button & Global Search Trigger */}
        <div className="flex items-center gap-3">
          <button
            id="mobile-menu-btn"
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-lg text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors"
            title="Open Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Global Search Bar (⌘ / Ctrl + K) */}
          <button
            id="global-search-btn"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#11161E] hover:bg-[#161D27] border border-[#202833] hover:border-[#3B82F6]/50 text-[#9AA4B2] hover:text-[#F5F7FA] text-xs transition-all w-48 sm:w-72 justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#667085] group-hover:text-[#3B82F6] transition-colors" />
              <span className="truncate">Search symbols, indices, F&O...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#202833] text-[10px] font-mono text-[#9AA4B2]">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Center/Right: Market Status, Notifications, Settings, Profile */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Market Session Pill */}
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#11161E] border border-[#202833] text-[11px] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="text-[#9AA4B2]">NSE:</span>
            <span className="text-[#F5F7FA] font-semibold">OPEN</span>
            <span className="text-[#667085] text-[10px]">|</span>
            <span className="text-[#22C55E] font-semibold">NIFTY 22,580.40</span>
          </div>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notificationsRef}>
            <button
              id="notifications-bell-btn"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-lg text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#3B82F6] ring-2 ring-[#080A0F]" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#11161E] border border-[#202833] shadow-2xl z-50 overflow-hidden">
                <NotificationsPanel onClose={() => setNotificationsOpen(false)} />
              </div>
            )}
          </div>

          {/* Theme Settings Button */}
          <button
            id="top-settings-btn"
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors"
            title="Settings & System Preferences"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              id="profile-menu-btn"
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center gap-2 p-1 pl-2 rounded-lg bg-[#11161E] hover:bg-[#161D27] border border-[#202833] transition-colors group"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#3B82F6] to-[#6366F1] flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-blue-500/30">
                T
              </div>
              <span className="text-xs font-medium text-[#F5F7FA] hidden sm:inline">Trader</span>
              <ChevronDown className="w-3 h-3 text-[#667085] group-hover:text-[#F5F7FA]" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#11161E] border border-[#202833] p-1.5 shadow-2xl z-50 font-sans text-xs">
                <div className="px-3 py-2 border-b border-[#202833] mb-1">
                  <p className="font-semibold text-[#F5F7FA]">Trader Account</p>
                  <p className="text-[11px] text-[#667085] truncate font-mono">trader@nexora.ai</p>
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
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors text-left"
                >
                  <span>Day-Trader Mode</span>
                  <span className="text-[10px] font-mono text-[#3B82F6] font-semibold">{isDayTrader ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  onClick={() => {
                    setSettingsOpen(true);
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[#9AA4B2] hover:text-[#F5F7FA] hover:bg-[#161D27] transition-colors text-left"
                >
                  <span>Trading Settings</span>
                  <Sliders className="w-3 h-3 text-[#667085]" />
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
