import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { MagneticButton } from '../common/MagneticButton';
import { FloatingDataParticles } from '../common/FloatingDataParticles';
import { LiveIndicator } from '../common/LiveIndicator';
import { Sparkline } from '../common/Sparkline';
import {
  Sparkles,
  ArrowRight,
  TrendingUp,
  Brain,
  Activity,
  Layers,
  Database,
  Cpu,
  Zap,
  ShieldCheck,
  ChevronRight,
  BarChart2,
} from 'lucide-react';

interface CinematicHeroProps {
  onExploreMarkets: () => void;
  onViewLiveData: () => void;
  onSelectStock?: (symbol: string) => void;
}

export const CinematicHero: React.FC<CinematicHeroProps> = ({
  onExploreMarkets,
  onViewLiveData,
  onSelectStock,
}) => {
  const [pulseTick, setPulseTick] = useState<number>(0);
  const [activeAsset, setActiveAsset] = useState<string>('NIFTY');

  // Simulated continuous market tick cycle
  useEffect(() => {
    const timer = setInterval(() => {
      setPulseTick((prev) => (prev + 1) % 1000);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const heroAssets = [
    { symbol: 'NIFTY 50', name: 'NSE Benchmark', price: 24852.15, change: '+0.82%', signal: 'BULLISH', score: 88, spark: [24650, 24710, 24690, 24780, 24820, 24852.15] },
    { symbol: 'NVDA', name: 'NVIDIA Corp', price: 132.85, change: '+3.47%', signal: 'BULLISH', score: 92, spark: [128.4, 129.5, 129.0, 131.2, 132.85] },
    { symbol: 'BANK NIFTY', name: 'NSE Bank Sector', price: 52140.80, change: '+1.05%', signal: 'BULLISH', score: 84, spark: [51600, 51750, 51900, 51850, 52140.8] },
    { symbol: 'RELIANCE', name: 'Reliance Ind.', price: 2985.40, change: '+0.94%', signal: 'BULLISH', score: 81, spark: [2950, 2962, 2955, 2970, 2985.4] },
  ];

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#080B11] via-[#090D15] to-[#05070B] border border-white/[0.09] p-6 sm:p-10 lg:p-14 overflow-hidden shadow-2xl backdrop-blur-2xl">
      {/* Floating Canvas Particles */}
      <FloatingDataParticles count={32} speed={0.4} />

      {/* Layer 1: Ambient Background Spotlights */}
      <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-blue-600/12 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] bg-purple-600/12 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-80 h-80 bg-cyan-500/8 rounded-full blur-[100px] pointer-events-none" />

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
        {/* LEFT COLUMN: Cinematic Storytelling & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-mono font-semibold tracking-wider">
            <LiveIndicator status="live" label="100ms TICK STREAM" />
            <span className="text-slate-500">•</span>
            <span className="text-cyan-400">NEXORA QUANT CORE</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.08]">
            Understand the Market.{' '}
            <span className="block mt-1 bg-gradient-to-r from-blue-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent">
              Before the Market Moves.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed font-sans">
            Next-generation financial intelligence combining real-time tick streaming, continuous Black-Scholes Greeks, walk-forward algorithmic ML models, and grounded AI copilot diagnostics.
          </p>

          {/* Action CTAs with Magnetic physics */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <MagneticButton
              onClick={onExploreMarkets}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-sm shadow-xl shadow-blue-500/30"
              glowColor="rgba(59, 130, 246, 0.5)"
            >
              <span>Explore Markets</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>

            <MagneticButton
              onClick={onViewLiveData}
              className="px-6 py-3.5 rounded-2xl bg-[#111724]/90 hover:bg-[#161F32] text-slate-200 font-semibold text-sm border border-white/[0.1] hover:border-cyan-500/40 shadow-lg"
              glowColor="rgba(6, 182, 212, 0.4)"
            >
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>View Live Data</span>
            </MagneticButton>
          </div>

          {/* Key Platform Badges */}
          <div className="pt-4 border-t border-white/[0.07] grid grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <div className="text-slate-400 text-[10px] uppercase">Engine Latency</div>
              <div className="text-white font-bold text-sm mt-0.5">&lt;8.2 ms</div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px] uppercase">Option Greeks</div>
              <div className="text-cyan-400 font-bold text-sm mt-0.5">Real-time</div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px] uppercase">AI Model</div>
              <div className="text-purple-400 font-bold text-sm mt-0.5">Groq 70B</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Real-Time Financial Intelligence Engine */}
        <div className="lg:col-span-6 relative">
          <div className="relative rounded-2xl bg-[#0D121E]/95 border border-white/[0.1] p-5 sm:p-6 shadow-2xl backdrop-blur-xl space-y-4 overflow-hidden">
            {/* Ambient inner glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Pipeline Stage Banner */}
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-[11px] font-mono font-bold tracking-wider text-white uppercase">
                  DATA → PROCESSING → INTELLIGENCE → INSIGHT
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-emerald-400 font-bold">
                ● STREAM ACTIVE
              </span>
            </div>

            {/* Active Asset Selector Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {heroAssets.map((asset) => {
                const isSelected = activeAsset === asset.symbol;
                return (
                  <div
                    key={asset.symbol}
                    onClick={() => {
                      setActiveAsset(asset.symbol);
                      if (onSelectStock) onSelectStock(asset.symbol);
                    }}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all duration-200 select-none ${
                      isSelected
                        ? 'bg-[#151D2D] border-blue-500/60 shadow-md shadow-blue-500/15'
                        : 'bg-[#101522]/80 hover:bg-[#151D2D]/60 border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-white">{asset.symbol}</span>
                      <span className="text-[10px] font-mono font-semibold text-emerald-400">{asset.change}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 mt-1 font-tabular">
                      ₹{asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simulated Live Processing Flow Diagram */}
            <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] relative overflow-hidden space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="flex items-center gap-1.5 text-white font-bold">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                  Neural Signal Consensus
                </span>
                <span className="text-purple-400 font-bold">CONFIDENCE: 91.4%</span>
              </div>

              {/* Animated Wave SVG */}
              <div className="h-20 w-full relative overflow-hidden">
                <svg className="w-full h-full" viewBox="0 0 400 80" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="heroWaveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,50 Q60,20 120,40 T240,30 T360,20 L400,25 L400,80 L0,80 Z"
                    fill="url(#heroWaveGrad)"
                  />
                  <path
                    d="M0,50 Q60,20 120,40 T240,30 T360,20 L400,25"
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Glowing crosshair dot */}
                  <circle cx="360" cy="20" r="4" fill="#60A5FA" className="animate-ping" />
                  <circle cx="360" cy="20" r="3" fill="#FFFFFF" />
                </svg>
              </div>

              {/* Live Intelligence Synthesis Card */}
              <div className="p-3 rounded-lg bg-[#141B2A]/90 border border-white/[0.08] flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                    <Brain className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white font-mono">Regime: Low Volatility Expansion</div>
                    <div className="text-[10px] text-slate-400">PCR: 1.18 • Skew Bullish • Monte Carlo 80% Valid</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-emerald-400 font-mono font-bold">+3.21% 30D Target</div>
                  <div className="text-[9px] text-slate-500">Direction: BUY</div>
                </div>
              </div>
            </div>

            {/* Micro Conduit Stream Bar */}
            <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1 text-slate-300">
                <Database className="w-3.5 h-3.5 text-blue-400" />
                Exchange L2 Depth
              </span>
              <span className="text-cyan-400">→</span>
              <span className="flex items-center gap-1 text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Black-Scholes
              </span>
              <span className="text-cyan-400">→</span>
              <span className="flex items-center gap-1 text-purple-300">
                <Brain className="w-3.5 h-3.5 text-purple-400" />
                Groq LPU 70B
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CinematicHero;
