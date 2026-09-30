/**
 * NEXORA AI Centralized Design System Tokens
 * Defines consistent surfaces, borders, typography, status colors, and micro-transitions.
 */

export const tokens = {
  colors: {
    // Deep obsidian & charcoal surfaces
    background: {
      primary: '#07090E',
      secondary: '#0B0F17',
      surface: '#10141E',
      surfaceElevated: '#151B28',
      surfaceHover: '#1B2232',
      surfaceActive: '#222B3F',
      glass: 'rgba(16, 20, 30, 0.72)',
      glassElevated: 'rgba(21, 27, 40, 0.85)',
    },
    // Borders & dividers
    border: {
      subtle: 'rgba(255, 255, 255, 0.05)',
      default: 'rgba(255, 255, 255, 0.09)',
      strong: 'rgba(255, 255, 255, 0.16)',
      focus: '#3B82F6',
      accentGlow: 'rgba(59, 130, 246, 0.25)',
      aiGlow: 'rgba(139, 92, 246, 0.25)',
    },
    // Typography
    text: {
      primary: '#F8FAFC',
      secondary: '#94A3B8',
      tertiary: '#64748B',
      disabled: '#475569',
      inverse: '#07090E',
    },
    // Semantics & Status (Financial)
    status: {
      positive: '#10B981', // Emerald 500
      positiveBg: 'rgba(16, 185, 129, 0.10)',
      positiveBorder: 'rgba(16, 185, 129, 0.24)',
      
      negative: '#F43F5E', // Rose 500
      negativeBg: 'rgba(244, 63, 94, 0.10)',
      negativeBorder: 'rgba(244, 63, 94, 0.24)',
      
      interactive: '#3B82F6', // Blue 500
      interactiveHover: '#2563EB',
      interactiveBg: 'rgba(59, 130, 246, 0.12)',
      interactiveBorder: 'rgba(59, 130, 246, 0.26)',

      ai: '#8B5CF6', // Violet 500
      aiBg: 'rgba(139, 92, 246, 0.12)',
      aiBorder: 'rgba(139, 92, 246, 0.28)',

      cyan: '#06B6D4',
      cyanBg: 'rgba(6, 182, 212, 0.12)',
      cyanBorder: 'rgba(6, 182, 212, 0.28)',
      
      warning: '#F59E0B', // Amber 500
      warningBg: 'rgba(245, 158, 11, 0.12)',
      warningBorder: 'rgba(245, 158, 11, 0.28)',
      
      neutral: '#64748B',
      neutralBg: 'rgba(100, 116, 139, 0.10)',
      neutralBorder: 'rgba(100, 116, 139, 0.20)',
    },
  },
  radius: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    '2xl': '20px',
    full: '9999px',
  },
  typography: {
    fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  transitions: {
    micro: 'all 0.12s cubic-bezier(0.16, 1, 0.3, 1)',
    fast: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
    normal: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
    smooth: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export default tokens;
