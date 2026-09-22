/**
 * NEXORA AI Centralized Design System Tokens
 * Defines consistent surfaces, borders, typography, status colors, and micro-transitions.
 */

export const tokens = {
  colors: {
    // Primary near-black background & charcoal surfaces
    background: {
      primary: '#090a0f',
      secondary: '#0e1117',
      surface: '#131620',
      surfaceElevated: '#181c28',
      surfaceHover: '#1e2332',
      surfaceActive: '#242a3c',
    },
    // Borders & dividers
    border: {
      subtle: 'rgba(255, 255, 255, 0.06)',
      default: 'rgba(255, 255, 255, 0.10)',
      strong: 'rgba(255, 255, 255, 0.18)',
      focus: '#3b82f6',
    },
    // Typography
    text: {
      primary: '#f8fafc',
      secondary: '#94a3b8',
      tertiary: '#64748b',
      disabled: '#475569',
      inverse: '#090a0f',
    },
    // Semantics & Status
    status: {
      positive: '#10b981', // Emerald 500
      positiveBg: 'rgba(16, 185, 129, 0.12)',
      positiveBorder: 'rgba(16, 185, 129, 0.28)',
      
      negative: '#f43f5e', // Rose 500
      negativeBg: 'rgba(244, 63, 94, 0.12)',
      negativeBorder: 'rgba(244, 63, 94, 0.28)',
      
      interactive: '#3b82f6', // Blue 500
      interactiveHover: '#2563eb',
      interactiveBg: 'rgba(59, 130, 246, 0.12)',
      interactiveBorder: 'rgba(59, 130, 246, 0.28)',
      
      warning: '#f59e0b', // Amber 500
      warningBg: 'rgba(245, 158, 11, 0.12)',
      warningBorder: 'rgba(245, 158, 11, 0.28)',
      
      neutral: '#64748b',
      neutralBg: 'rgba(100, 116, 139, 0.12)',
      neutralBorder: 'rgba(100, 116, 139, 0.24)',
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
    fontMono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    fontSans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  transitions: {
    fast: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
    normal: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
    smooth: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export default tokens;
