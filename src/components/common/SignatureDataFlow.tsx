import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Database,
  Cpu,
  BarChart3,
  Brain,
  Sparkles,
  LayoutDashboard,
  Activity,
  Layers,
  Zap,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

interface NetworkNode {
  id: string;
  name: string;
  role: string;
  metric: string;
  unit: string;
  icon: React.ElementType;
  accent: string;
  glow: string;
  status: string;
  description: string;
}

export const SignatureDataFlow: React.FC<{ interactive?: boolean; className?: string }> = ({
  interactive = true,
  className = '',
}) => {
  const [activeStage, setActiveStage] = useState<number>(0);

  const stages: NetworkNode[] = [
    {
      id: 'market-data',
      name: 'MARKET DATA',
      role: 'L2 Tick Ingestion',
      metric: '1,240,500',
      unit: 'ticks/sec',
      icon: Database,
      accent: '#3B82F6',
      glow: 'rgba(59, 130, 246, 0.45)',
      status: 'UPSTOX & DIRECT NSE',
      description: 'Zero-latency WebSocket streams and full order book depth snapshots.',
    },
    {
      id: 'realtime-engine',
      name: 'REAL-TIME ENGINE',
      role: 'Greeks & Volatility',
      metric: '0.84',
      unit: 'ms parse',
      icon: Cpu,
      accent: '#06B6D4',
      glow: 'rgba(6, 182, 212, 0.45)',
      status: 'IN-MEMORY GREEKS',
      description: 'Continuous Black-Scholes Delta, Gamma, Theta, Vega & PCR calculations.',
    },
    {
      id: 'analytics-core',
      name: 'ANALYTICS CORE',
      role: 'Quant Feature Extraction',
      metric: '142',
      unit: 'factors/tick',
      icon: BarChart3,
      accent: '#6366F1',
      glow: 'rgba(99, 102, 241, 0.45)',
      status: 'SIGNAL MATRIX',
      description: 'Multi-timeframe VWAP, momentum divergence, and liquidity profile mapping.',
    },
    {
      id: 'ai-engine',
      name: 'AI ENGINE',
      role: 'Neural Inference',
      metric: '70B',
      unit: 'params LPU',
      icon: Brain,
      accent: '#8B5CF6',
      glow: 'rgba(139, 92, 246, 0.55)',
      status: 'WALK-FORWARD ML',
      description: 'Walk-forward ensemble models (XGBoost, LSTM, Gemini 2.5) with Monte Carlo bounds.',
    },
    {
      id: 'market-insights',
      name: 'MARKET INSIGHTS',
      role: 'Synthesis & Regimes',
      metric: '92.4%',
      unit: 'confidence',
      icon: Sparkles,
      accent: '#EC4899',
      glow: 'rgba(236, 72, 153, 0.45)',
      status: 'ALPHA SIGNALS',
      description: 'Probabilistic target prices, expected delta, and market volatility regime flags.',
    },
    {
      id: 'dashboard',
      name: 'DASHBOARD',
      role: 'Terminal Execution',
      metric: '12',
      unit: 'ms round-trip',
      icon: LayoutDashboard,
      accent: '#10B981',
      glow: 'rgba(16, 185, 129, 0.5)',
      status: 'COMMAND CENTER',
      description: 'Institutional charting, 1-click execution routing, and automated armed guards.',
    },
  ];

  // Cycling photon pulse animation across the 6 stages
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % stages.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [stages.length]);

  return (
    <div className={`relative rounded-3xl bg-[#07090E]/90 border border-white/[0.08] p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden ${className}`}>
      {/* Background radial spotlights */}
      <div className="absolute top-1/2 -left-20 -translate-y-1/2 w-72 h-72 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 -right-20 -translate-y-1/2 w-72 h-72 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.07] relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-xs font-mono font-bold tracking-wider uppercase mb-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <span>SIGNATURE QUANT ARCHITECTURE</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            The Flow of Financial Intelligence
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
            Autonomous streaming pipeline routing real-time exchange ticks through high-throughput quantitative calculation and neural reasoning.
          </p>
        </div>

        {/* Live Stage Status Indicator */}
        <div className="flex items-center gap-2 font-mono text-xs text-slate-300 bg-white/[0.04] border border-white/[0.08] px-3.5 py-2 rounded-xl shrink-0">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>STAGE 0{activeStage + 1}: <strong className="text-white">{stages[activeStage].name}</strong></span>
        </div>
      </div>

      {/* SVG Connecting Flow Rail (Desktop View) */}
      <div className="hidden lg:block relative py-6 my-2">
        <svg className="w-full h-10 overflow-visible" viewBox="0 0 1000 40" preserveAspectRatio="none">
          <defs>
            <linearGradient id="signatureGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="20%" stopColor="#06B6D4" />
              <stop offset="40%" stopColor="#6366F1" />
              <stop offset="60%" stopColor="#8B5CF6" />
              <stop offset="80%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <filter id="sigGlow">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Static track */}
          <line x1="40" y1="20" x2="960" y2="20" stroke="rgba(255,255,255,0.08)" strokeWidth="3" strokeLinecap="round" />

          {/* Animated pulsing stream */}
          <line
            x1="40"
            y1="20"
            x2="960"
            y2="20"
            stroke="url(#signatureGrad)"
            strokeWidth="3.5"
            strokeDasharray="14 14"
            strokeLinecap="round"
            className="animate-flow-dash"
            filter="url(#sigGlow)"
          />

          {/* Node Milestones */}
          {[80, 248, 416, 584, 752, 920].map((cx, idx) => {
            const isCurrent = activeStage === idx;
            return (
              <g key={idx}>
                {/* Expanding pulse ring when active */}
                {isCurrent && (
                  <circle
                    cx={cx}
                    cy="20"
                    r="12"
                    fill="none"
                    stroke={stages[idx].accent}
                    strokeWidth="1.5"
                    className="animate-ping"
                    opacity={0.6}
                  />
                )}
                <circle cx={cx} cy="20" r="7" fill="#07090E" stroke={isCurrent ? stages[idx].accent : 'rgba(255,255,255,0.4)'} strokeWidth="2.5" />
                <circle cx={cx} cy="20" r="3" fill={isCurrent ? '#FFFFFF' : stages[idx].accent} />
              </g>
            );
          })}
        </svg>
      </div>

      {/* 6 Layered Network Nodes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 pt-4 relative z-10">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isActive = activeStage === idx;

          return (
            <motion.div
              key={stage.id}
              onClick={() => interactive && setActiveStage(idx)}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className={`relative rounded-2xl p-4 cursor-pointer transition-all duration-300 border flex flex-col justify-between select-none ${
                isActive
                  ? 'bg-[#121826] border-white/30 shadow-2xl scale-[1.02]'
                  : 'bg-[#0B0F17]/90 hover:bg-[#121826]/70 border-white/[0.07] hover:border-white/15'
              }`}
              style={{
                boxShadow: isActive ? `0 14px 30px -6px ${stage.glow}` : undefined,
              }}
            >
              {/* Top Tag & Indicator */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
                  0{idx + 1}
                </span>
                <span
                  className="w-2 h-2 rounded-full transition-transform"
                  style={{
                    backgroundColor: stage.accent,
                    transform: isActive ? 'scale(1.4)' : 'scale(1)',
                    boxShadow: isActive ? `0 0 8px ${stage.accent}` : undefined,
                  }}
                />
              </div>

              {/* Node Icon & Name */}
              <div className="space-y-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md transition-transform"
                  style={{
                    backgroundColor: `${stage.accent}20`,
                    borderColor: `${stage.accent}40`,
                    borderWidth: '1px',
                  }}
                >
                  <Icon className="w-5 h-5" style={{ color: stage.accent }} />
                </div>

                <div>
                  <h4 className="font-extrabold text-white text-xs sm:text-sm tracking-tight leading-snug">
                    {stage.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-medium">{stage.role}</p>
                </div>
              </div>

              {/* Metric Box */}
              <div className="my-3 py-2 px-2.5 rounded-xl bg-black/40 border border-white/[0.05]">
                <div className="text-base font-bold font-mono text-white tracking-tight">{stage.metric}</div>
                <div className="text-[9px] text-slate-400 font-mono uppercase">{stage.unit}</div>
              </div>

              {/* Description */}
              <p className="text-[10px] text-slate-400 leading-relaxed pt-1 border-t border-white/[0.06]">
                {stage.description}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default SignatureDataFlow;
