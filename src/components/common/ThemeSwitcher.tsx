import React, { useState, useRef, useEffect } from 'react';
import { useApp, ThemeMode } from '../../context/AppContext';
import { Sun, Moon, Check, ChevronDown, Sparkles, Zap, SunMedium } from 'lucide-react';

interface ThemeSwitcherProps {
  variant?: 'header' | 'drawer' | 'compact';
  className?: string;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { theme, setTheme, toggleTheme, isDayTrader } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Mobile Drawer Full-Width Variant
  if (variant === 'drawer') {
    return (
      <div className={`p-3 rounded-xl border transition-colors ${
        isDayTrader 
          ? 'bg-slate-50 border-slate-200' 
          : 'bg-neutral-900/90 border-neutral-800'
      } ${className}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Display Mode
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/20">
            Alt+T
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {/* Deep-Space Option */}
          <button
            id="theme-drawer-deep-space-btn"
            onClick={() => setTheme('deep-space')}
            className={`flex flex-col items-start gap-1 p-2.5 rounded-lg border text-left transition-all ${
              theme === 'deep-space'
                ? 'bg-blue-950/60 border-blue-500/60 text-white shadow-sm'
                : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold">Deep-Space</span>
              </div>
              {theme === 'deep-space' && <Check className="w-3.5 h-3.5 text-blue-400" />}
            </div>
            <p className="text-[10px] text-neutral-400 leading-tight">
              Default institutional dark mode
            </p>
          </button>

          {/* Day-Trader Option */}
          <button
            id="theme-drawer-day-trader-btn"
            onClick={() => setTheme('day-trader')}
            className={`flex flex-col items-start gap-1 p-2.5 rounded-lg border text-left transition-all ${
              theme === 'day-trader'
                ? 'bg-amber-500/15 border-amber-500/60 text-slate-900 shadow-sm'
                : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">Day-Trader</span>
              </div>
              {theme === 'day-trader' && <Check className="w-3.5 h-3.5 text-amber-600" />}
            </div>
            <p className="text-[10px] text-neutral-500 leading-tight">
              High-contrast for sunlit desks
            </p>
          </button>
        </div>
      </div>
    );
  }

  // Compact Variant (Icon with quick toggle)
  if (variant === 'compact') {
    return (
      <button
        id="theme-toggle-compact-btn"
        onClick={toggleTheme}
        className={`p-2 rounded-lg border transition-all ${
          isDayTrader
            ? 'bg-white hover:bg-slate-100 text-amber-600 border-slate-200 shadow-sm'
            : 'bg-neutral-900 hover:bg-neutral-800 text-cyan-400 border-neutral-800'
        } ${className}`}
        title={`Current: ${isDayTrader ? 'Day-Trader Mode (Light)' : 'Deep-Space Mode (Dark)'} — Click to switch (Alt+T)`}
      >
        {isDayTrader ? (
          <Sun className="w-4 h-4 text-amber-500 animate-in spin-in-90 duration-200" />
        ) : (
          <Moon className="w-4 h-4 text-cyan-400 animate-in spin-in-90 duration-200" />
        )}
      </button>
    );
  }

  // Primary Header Variant: Explicit Segmented Switcher + Detailed Dropdown
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Explicit Theme Switcher Control */}
      <div className="flex items-center rounded-lg border bg-neutral-900 border-neutral-800 p-0.5 shadow-sm">
        {/* Deep-Space Segment */}
        <button
          id="theme-btn-deep-space"
          onClick={() => {
            if (theme !== 'deep-space') setTheme('deep-space');
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
            theme === 'deep-space'
              ? 'bg-neutral-800 text-cyan-300 shadow-inner border border-neutral-700/60'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
          }`}
          title="Switch to Deep-Space Theme (Institutional Low-Light Mode)"
        >
          <Moon className={`w-3.5 h-3.5 ${theme === 'deep-space' ? 'text-cyan-400' : 'text-neutral-500'}`} />
          <span className="hidden sm:inline">Deep-Space</span>
        </button>

        {/* Day-Trader Segment */}
        <button
          id="theme-btn-day-trader"
          onClick={() => {
            if (theme !== 'day-trader') setTheme('day-trader');
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
            theme === 'day-trader'
              ? 'bg-amber-500/20 text-amber-500 shadow-inner border border-amber-500/40 font-bold'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
          }`}
          title="Switch to Day-Trader Mode (High-Contrast for High-Light / Sunlit Environments)"
        >
          <Sun className={`w-3.5 h-3.5 ${theme === 'day-trader' ? 'text-amber-500' : 'text-neutral-500'}`} />
          <span className="hidden sm:inline">Day-Trader</span>
        </button>

        {/* Info & Options Dropdown Trigger */}
        <button
          id="theme-switcher-menu-toggle"
          onClick={() => setIsOpen(!isOpen)}
          className="px-1.5 py-1 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
          title="Theme Options & Ambient Lighting Guide"
        >
          <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Explanatory Dropdown Menu */}
      {isOpen && (
        <div
          id="theme-switcher-dropdown"
          className="absolute right-0 mt-2 w-72 rounded-xl bg-neutral-900 border border-neutral-750 shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Terminal Lighting Modes
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Alt + T
            </span>
          </div>

          <div className="space-y-1.5">
            {/* Deep Space Item */}
            <button
              id="theme-dropdown-select-deep-space"
              onClick={() => {
                setTheme('deep-space');
                setIsOpen(false);
              }}
              className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg border text-left transition-all ${
                theme === 'deep-space'
                  ? 'bg-blue-950/50 border-blue-500/50 text-white'
                  : 'bg-neutral-950/50 border-neutral-800/80 hover:bg-neutral-800 text-neutral-300'
              }`}
            >
              <div className="p-1.5 rounded-md bg-neutral-900 border border-neutral-700/60 mt-0.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Deep-Space Theme</span>
                  {theme === 'deep-space' && (
                    <span className="text-[10px] font-semibold text-cyan-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                  Default institutional low-light theme with deep charcoal canvas and neon signals.
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-neutral-400 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                  <span>Best for: Evening trading & low glare</span>
                </div>
              </div>
            </button>

            {/* Day Trader Item */}
            <button
              id="theme-dropdown-select-day-trader"
              onClick={() => {
                setTheme('day-trader');
                setIsOpen(false);
              }}
              className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg border text-left transition-all ${
                theme === 'day-trader'
                  ? 'bg-amber-500/15 border-amber-500/50 text-slate-900'
                  : 'bg-neutral-950/50 border-neutral-800/80 hover:bg-neutral-800 text-neutral-300'
              }`}
            >
              <div className="p-1.5 rounded-md bg-neutral-900 border border-neutral-700/60 mt-0.5">
                <SunMedium className="w-4 h-4 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Day-Trader Light Mode</span>
                  {theme === 'day-trader' && (
                    <span className="text-[10px] font-semibold text-amber-600 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                  High-contrast daylight theme engineered for sunlit trading floors and high ambient light.
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-amber-500 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  <span>Best for: Sunlight, office glare, presentations</span>
                </div>
              </div>
            </button>
          </div>

          <div className="mt-2.5 pt-2 border-t border-neutral-800 flex items-center justify-between text-[10px] text-neutral-400">
            <span>Instant toggle:</span>
            <kbd className="px-1.5 py-0.5 font-mono bg-neutral-950 rounded border border-neutral-800 text-neutral-300">
              Alt + T
            </kbd>
          </div>
        </div>
      )}
    </div>
  );
};
