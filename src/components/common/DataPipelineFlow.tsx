import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Database,
  Cpu,
  Brain,
  Sparkles,
  CheckCircle2,
  Activity,
  Layers,
  Zap,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

interface PipelineNode {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
  metricLabel: string;
  icon: React.ElementType;
  accent: string;
  borderGlow: string;
  badge: string;
  details: string[];
}

export const DataPipelineFlow: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [activeNode, setActiveNode] = useState<number>(2); // Default to AI Analysis

  const nodes: PipelineNode[] = [
    {
      id: 'market-data',
      title: 'Market Data',
      subtitle: 'NSE / BSE / NASDAQ Feeds',
      metric: '1.2M ticks/s',
      metricLabel: 'L2/L3 Throughput',
      icon: Database,
      accent: 'from-blue-500 to-cyan-500',
      borderGlow: 'rgba(6, 182, 212, 0.4)',
      badge: 'FEED STREAM',
      details: ['WebSocket & Upstox L2 ticks', 'Option chain order depth', 'Historical OHLCV persistence'],
    },
    {
      id: 'rt-processing',
      title: 'Real-Time Processing',
      subtitle: 'Stream Engine & Greeks',
      metric: '<8ms',
      metricLabel: 'Calculation Latency',
      icon: Cpu,
      accent: 'from-cyan-500 to-blue-600',
      borderGlow: 'rgba(59, 130, 246, 0.4)',
      badge: 'IN-MEMORY',
      details: ['Black-Scholes Greeks Engine', 'PCR & Max Pain calculation', 'Bollinger & VWAP continuous calc'],
    },
    {
      id: 'ai-analysis',
      title: 'AI Analysis',
      subtitle: 'Ensemble ML & Deep Reasoning',
      metric: 'LPU 70B',
      metricLabel: 'Groq + Gemini Multi-model',
      icon: Brain,
      accent: 'from-indigo-500 to-purple-600',
      borderGlow: 'rgba(139, 92, 246, 0.5)',
      badge: 'NEURAL CORE',
      details: ['Walk-forward XGBoost & LSTM', 'Macro news sentiment scoring', 'Monte Carlo 80/95% price bounds'],
    },
    {
      id: 'insights',
      title: 'Insights',
      subtitle: 'Quant Signals & Diagnostics',
      metric: '91.4%',
      metricLabel: 'Directional Confidence',
      icon: Sparkles,
      accent: 'from-purple-500 to-pink-500',
      borderGlow: 'rgba(236, 72, 153, 0.4)',
      badge: 'SYNTHESIS',
      details: ['Multi-horizon price targets', 'Regime classification: Low Vol', 'Dynamic volatility skew charts'],
    },
    {
      id: 'decision-support',
      title: 'Decision Support',
      subtitle: 'Execution & Risk Guards',
      metric: '0-Slippage',
      metricLabel: 'Paper & Live Routing',
      icon: CheckCircle2,
      accent: 'from-emerald-500 to-teal-500',
      borderGlow: 'rgba(16, 185, 129, 0.4)',
      badge: 'EXECUTION',
      details: ['Automated price alert triggers', '1-Click paper/real order routing', 'Position risk & dividend tracking'],
    },
  ];

  return (
    <div className="w-full relative rounded-2xl bg-[#0B0F17]/90 border border-white/[0.08] p-5 sm:p-7 shadow-2xl backdrop-blur-xl overflow-hidden">
      {/* Background ambient gradient glow */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-white/[0.06] relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-[11px] font-mono font-semibold tracking-wider uppercase mb-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>Autonomous Intelligence Flow Pipeline</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            From Raw Tick Stream to Actionable Alpha
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Continuous sub-millisecond data transformation pipeline powered by institutional quantitative models.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 rounded-lg shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>ALL SYSTEMS NORMAL • 12ms E2E</span>
        </div>
      </div>

      {/* SVG Connecting Line with Animated Stream Pulse (Desktop / Tablet) */}
      <div className="hidden lg:block relative py-8">
        <svg className="w-full h-8 overflow-visible" viewBox="0 0 1000 32" preserveAspectRatio="none">
          <defs>
            <linearGradient id="pipelineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.8" />
              <stop offset="25%" stopColor="#06B6D4" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.9" />
              <stop offset="75%" stopColor="#EC4899" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.9" />
            </linearGradient>
            <filter id="glowFilter" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background rail */}
          <line x1="50" y1="16" x2="950" y2="16" stroke="rgba(255,255,255,0.08)" strokeWidth="4" strokeLinecap="round" />

          {/* Animated pulsing stream */}
          <line
            x1="50"
            y1="16"
            x2="950"
            y2="16"
            stroke="url(#pipelineGrad)"
            strokeWidth="3"
            strokeDasharray="12 12"
            strokeLinecap="round"
            className="animate-flow-dash"
            filter="url(#glowFilter)"
          />

          {/* Milestone circular dots */}
          {[100, 300, 500, 700, 900].map((cx, idx) => (
            <g key={idx}>
              <circle cx={cx} cy="16" r="6" fill="#0B0F17" stroke="white" strokeWidth="2" />
              <circle
                cx={cx}
                cy="16"
                r="3"
                fill={idx === activeNode ? '#8B5CF6' : '#3B82F6'}
                className="animate-pulse"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Nodes Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5 pt-4 relative z-10">
        {nodes.map((node, index) => {
          const Icon = node.icon;
          const isActive = activeNode === index;

          return (
            <motion.div
              key={node.id}
              onClick={() => setActiveNode(index)}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className={`relative rounded-xl p-4 cursor-pointer transition-all duration-200 border flex flex-col justify-between ${
                isActive
                  ? 'bg-[#151B28] border-white/25 shadow-lg ring-1 ring-white/10'
                  : 'bg-[#10141E]/90 hover:bg-[#151B28]/80 border-white/[0.07] hover:border-white/15'
              }`}
              style={{
                boxShadow: isActive ? `0 10px 25px -5px ${node.borderGlow}` : undefined,
              }}
            >
              {/* Step counter pill & badge */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
                  STEP 0{index + 1}
                </span>
                <span className="text-[9px] font-mono tracking-wider text-slate-400">
                  {node.badge}
                </span>
              </div>

              {/* Node Icon & Titles */}
              <div className="space-y-2">
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${node.accent} flex items-center justify-center text-white shadow-md transition-transform ${
                    isActive ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div>
                  <h4 className="font-bold text-white text-sm sm:text-base flex items-center gap-1.5">
                    {node.title}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">{node.subtitle}</p>
                </div>
              </div>

              {/* Metrics Box */}
              <div className="my-3 py-2 px-2.5 rounded-lg bg-black/40 border border-white/[0.05]">
                <div className="text-base font-bold font-mono text-white tracking-tight">{node.metric}</div>
                <div className="text-[10px] text-slate-400 font-mono">{node.metricLabel}</div>
              </div>

              {/* Bullet Features */}
              <ul className="space-y-1 text-[11px] text-slate-300 pt-1 border-t border-white/[0.06]">
                {node.details.map((detail, dIdx) => (
                  <li key={dIdx} className="flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-cyan-400 shrink-0" />
                    <span className="truncate">{detail}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default DataPipelineFlow;
