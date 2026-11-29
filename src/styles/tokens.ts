/**
 * NEXORA AI Centralized Design System Tokens
 * Sovereign Obsidian & Champagne Gold Institutional Palette
 */

export const tokens = {
  colors: {
    // Primary warm obsidian canvas & graphite surfaces
    background: {
      primary: '#0B0C0B',
      secondary: '#101211',
      surface: '#151816',
      surfaceElevated: '#1D211E',
      surfaceHover: '#232825',
      surfaceActive: '#2C332E',
    },
    // Hairline borders & dividers
    border: {
      subtle: 'rgba(244, 243, 238, 0.06)',
      default: '#262C28',
      strong: '#37403B',
      focus: '#D4A853',
    },
    // Warm alabaster typography
    text: {
      primary: '#F4F3EE',
      secondary: '#A6ACA6',
      tertiary: '#767E78',
      disabled: '#525954',
      inverse: '#0B0C0B',
    },
    // Semantics & Status
    status: {
      positive: '#10B981', // Emerald 500
      positiveBg: 'rgba(16, 185, 129, 0.12)',
      positiveBorder: 'rgba(16, 185, 129, 0.28)',

      negative: '#F43F5E', // Rose 500
      negativeBg: 'rgba(244, 63, 94, 0.12)',
      negativeBorder: 'rgba(244, 63, 94, 0.28)',

      interactive: '#D4A853', // Burnished Champagne Gold
      interactiveHover: '#E3BC6C',
      interactiveBg: 'rgba(212, 168, 83, 0.12)',
      interactiveBorder: 'rgba(212, 168, 83, 0.30)',

      ai: '#14B8A6', // Precision Jade-Teal
      aiBg: 'rgba(20, 184, 166, 0.12)',
      aiBorder: 'rgba(20, 184, 166, 0.30)',

      warning: '#F59E0B', // Amber 500
      warningBg: 'rgba(245, 158, 11, 0.12)',
      warningBorder: 'rgba(245, 158, 11, 0.28)',

      neutral: '#767E78',
      neutralBg: 'rgba(118, 126, 120, 0.12)',
      neutralBorder: 'rgba(118, 126, 120, 0.24)',
    },
  },
  radius: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '9999px',
  },
  typography: {
    fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontDisplay: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    fontSans: '"DM Sans", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  transitions: {
    fast: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
    normal: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
    smooth: 'all 0.32s cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export default tokens;
