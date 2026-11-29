import React, { useState, useRef, useEffect } from 'react';
import { useApp, ThemeMode } from '../../context/AppContext';
import { Sun, Moon, Check, ChevronDown, Palette } from 'lucide-react';

interface ThemeSwitcherProps {
  variant?: 'header' | 'drawer' | 'compact';
  className?: string;
}

export const THEME_OPTIONS: Array<{
  id: ThemeMode;
  name: string;
  shortName: string;
  description: string;
  swatches: [string, string, string];
  isLight?: boolean;
}> = [
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    shortName: 'Obsidian',
    description: 'Warm obsidian surfaces with burnished champagne gold and precision teal.',
    swatches: ['#0B0C0B', '#D4A853', '#14B8A6'],
  },
  {
    id: 'porcelain-ivory',
    name: 'Porcelain Ivory',
    shortName: 'Porcelain',
    description: 'Crisp archival daylight canvas with deep burnished bronze accents.',
    swatches: ['#F5F4EF', '#9E6F16', '#0F766E'],
    isLight: true,
  },
  {
    id: 'midnight-emerald',
    name: 'Midnight Emerald',
    shortName: 'Emerald',
    description: 'Deep pine-charcoal dark canvas paired with luminous emerald and gold.',
    swatches: ['#060D0B', '#10B981', '#D4A853'],
  },
  {
    id: 'copper-slate',
    name: 'Copper Espresso',
    shortName: 'Copper',
    description: 'Warm architectural espresso surfaces with burnished copper accents.',
    swatches: ['#0D0B0C', '#E07A5F', '#DFB560'],
  },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { theme, setTheme, toggleTheme, isDayTrader } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentOption = THEME_OPTIONS.find((t) => t.id === theme) || THEME_OPTIONS[0];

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
      <div className={`p-3 rounded-xl border bg-surface border-hairline transition-colors ${className}`}>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-ink-secondary">Color Theme</span>
          <span className="text-[10px] font-mono text-ink-muted">Alt+T</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`flex flex-col items-start gap-1.5 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent/12 border-accent text-ink'
                    : 'bg-inset border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-hairline-strong shrink-0"
                      style={{ backgroundColor: opt.swatches[1] }}
                    />
                    <span className="text-xs font-semibold truncate">{opt.shortName}</span>
                  </div>
                  {active && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Compact Variant (Quick Dark/Light Toggle)
  if (variant === 'compact') {
    return (
      <button
        id="theme-toggle-compact-btn"
        onClick={toggleTheme}
        className={`p-2 rounded-lg border bg-surface hover:bg-elevated text-accent border-hairline transition-colors cursor-pointer ${className}`}
        title={`Current: ${currentOption.name} — Click to toggle light/dark (Alt+T)`}
      >
        {isDayTrader ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    );
  }

  // Primary Header Variant: Compact Palette Dropdown Selector
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        id="theme-switcher-menu-toggle"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface hover:bg-elevated border border-hairline hover:border-hairline-strong text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
        title="Switch Website Color Theme (Alt+T)"
      >
        <span className="flex items-center -space-x-1">
          <span
            className="w-3 h-3 rounded-full border border-hairline-strong"
            style={{ backgroundColor: currentOption.swatches[0] }}
          />
          <span
            className="w-3 h-3 rounded-full border border-hairline-strong"
            style={{ backgroundColor: currentOption.swatches[1] }}
          />
        </span>
        <span className="hidden md:inline text-ink-secondary">{currentOption.shortName}</span>
        <ChevronDown
          className={`w-3 h-3 text-ink-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          id="theme-switcher-dropdown"
          className="absolute right-0 mt-2 w-76 rounded-xl bg-surface border border-hairline shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-hairline">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Palette className="w-3.5 h-3.5 text-accent" />
              <span>Color Palette</span>
            </div>
            <span className="text-[11px] font-mono text-ink-muted">Alt + T</span>
          </div>

          <div className="space-y-1.5">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`theme-dropdown-select-${opt.id}`}
                  onClick={() => {
                    setTheme(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start gap-3 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent/10 border-accent/60 text-ink'
                      : 'bg-inset/70 border-hairline hover:bg-elevated text-ink-secondary hover:text-ink'
                  }`}
                >
                  <div className="flex items-center gap-1 pt-0.5 shrink-0">
                    {opt.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3.5 h-3.5 rounded-full border border-hairline-strong"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">{opt.name}</span>
                      {active && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                    </div>
                    <p className="text-[11px] text-ink-secondary mt-0.5 leading-snug">
                      {opt.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
