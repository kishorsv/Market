import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import { NotificationsPanel } from '../notifications/NotificationsPanel';
import { SettingsModal } from '../settings/SettingsModal';
import { ThemeSwitcher } from './ThemeSwitcher';
import {
  Search,
  Bell,
  Sliders,
  Settings,
  Menu,
  ChevronDown,
} from 'lucide-react';

interface TopNavbarProps {
  onToggleMobileMenu: () => void;
  collapsed: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleMobileMenu, collapsed }) => {
  const { setIsSearchOpen, isDayTrader, toggleTheme } = useApp();
  const { unreadCount } = useRealtimeMarket();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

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
        className={`sticky top-0 z-30 h-14 bg-canvas/90 backdrop-blur-md border-b border-hairline px-4 sm:px-6 flex items-center justify-between gap-4 transition-all duration-200
          ${collapsed ? 'lg:pl-22' : 'lg:pl-68'}
        `}
      >
        {/* Left: Mobile Menu Button & Global Search Trigger */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            id="mobile-menu-btn"
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
            title="Open Navigation"
            aria-label="Open Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Global Search Bar (Cmd / Ctrl + K) */}
          <button
            id="global-search-btn"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-surface hover:bg-elevated border border-hairline hover:border-accent/50 text-ink-secondary hover:text-ink text-xs transition-colors w-48 sm:w-72 justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent transition-colors shrink-0" />
              <span className="truncate">Search symbols, indices, F&O...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-inset border border-hairline text-[10px] font-mono text-ink-muted shrink-0">
              <span>⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Right: Clean Market Summary, Theme Switcher, Notifications, Settings, Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Unboxed Market Metadata */}
          <div className="hidden xl:flex items-center gap-2 text-xs text-ink-secondary font-mono tabular-nums pr-2">
            <span>NSE Open</span>
            <span aria-hidden="true" className="text-ink-muted">·</span>
            <span className="text-emerald-500 font-semibold">NIFTY 22,580.40</span>
          </div>

          {/* Instant 4-Theme Palette Switcher */}
          <ThemeSwitcher variant="header" />

          {/* Notifications Dropdown */}
          <div className="relative" ref={notificationsRef}>
            <button
              id="notifications-bell-btn"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent ring-2 ring-canvas" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface border border-hairline shadow-2xl z-50 overflow-hidden">
                <NotificationsPanel onClose={() => setNotificationsOpen(false)} />
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            id="top-settings-btn"
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
            title="Settings & System Preferences"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              id="profile-menu-btn"
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center gap-2 p-1 pl-2 pr-2 rounded-lg bg-surface hover:bg-elevated border border-hairline transition-colors group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-md bg-accent text-accent-contrast flex items-center justify-center text-xs font-bold">
                T
              </div>
              <span className="text-xs font-medium text-ink hidden sm:inline whitespace-nowrap">Trader</span>
              <ChevronDown className="w-3 h-3 text-ink-muted group-hover:text-ink transition-colors" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface border border-hairline p-1.5 shadow-2xl z-50 font-sans text-xs">
                <div className="px-3 py-2 border-b border-hairline mb-1">
                  <p className="font-semibold text-ink">Trader Account</p>
                  <p className="text-[11px] text-ink-muted truncate font-mono">trader@nexora.ai</p>
                </div>
                <button
                  onClick={() => {
                    toggleTheme();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated transition-colors text-left cursor-pointer"
                >
                  <span>Porcelain Light Mode</span>
                  <span className="text-[10px] font-mono text-accent font-semibold">
                    {isDayTrader ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  onClick={() => {
                    setSettingsOpen(true);
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-elevated transition-colors text-left cursor-pointer"
                >
                  <span>Trading Settings</span>
                  <Sliders className="w-3.5 h-3.5 text-ink-muted" />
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
