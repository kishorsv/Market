import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { DataPipelineFlow } from '../common/DataPipelineFlow';
import { DataFlowStream } from '../common/DataFlowStream';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { Sparkline } from '../common/Sparkline';
import {
  Brain,
  TrendingUp,
  SlidersHorizontal,
  Activity,
  Cpu,
  ShieldCheck,
  Zap,
  ArrowRight,
  Layers,
  Sparkles,
  ChevronRight,
  Globe2,
  Lock,
  BarChart3,
  GitBranch,
  Terminal,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { setActivePage, setSelectedSymbol } = useApp();
  const [liveCatalog, setLiveCatalog] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    api
      .getMarketOverview()
      .then((data) => {
        if (mounted && data?.indices) {
          setLiveCatalog(data.indices.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const featuredStocks = liveCatalog.length > 0
    ? liveCatalog
    : [
        { symbol: 'NIFTY 50', name: 'NSE Nifty Benchmark', price: 24852.15, change: 202.4, changePercent: 0.82, signal: 'BULLISH', score: 88, sparkline: [24650, 24710, 24690, 24780, 24820, 24852.15] },
        { symbol: 'BANK NIFTY', name: 'NSE Banking Sector', price: 52140.80, change: 542.1, changePercent: 1.05, signal: 'BULLISH', score: 84, sparkline: [51600, 51750, 51900, 51850, 52020, 52140.8] },
        { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2985.40, change: 27.8, changePercent: 0.94, signal: 'BULLISH', score: 81, sparkline: [2950, 2962, 2955, 2970, 2980, 2985.4] },
        { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 132.85, change: 4.45, changePercent: 3.47, signal: 'BULLISH', score: 88, sparkline: [128.4, 129.5, 129.0, 131.2, 132.85] },
      ];

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('dashboard');
  };

  return (
    <div className="space-y-16 py-6 max-w-7xl mx-auto px-2 sm:px-4">
      {/* 1. HERO SECTION */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#0B0F17] via-[#0D121D] to-[#07090E] border border-white/[0.08] p-6 sm:p-12 lg:p-16 overflow-hidden shadow-2xl">
        {/* Subtle Ambient Radial Gradients & Glow */}
        <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-blue-600/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-36 -right-36 w-[450px] h-[450px] bg-purple-600/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Floating Financial Data Elements */}
        <div className="hidden xl:block absolute top-12 left-10 p-2.5 rounded-xl bg-[#121826]/80 border border-white/[0.08] shadow-lg text-[11px] font-mono text-slate-300 animate-float-gentle">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="font-bold text-white">NSE NIFTY</span>
            <span className="text-emerald-400 font-bold">+0.82%</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">PCR: 1.18 • IV: 13.4%</div>
        </div>

        <div className="hidden xl:block absolute bottom-16 right-10 p-2.5 rounded-xl bg-[#121826]/80 border border-white/[0.08] shadow-lg text-[11px] font-mono text-slate-300 animate-float-gentle" style={{ animationDelay: '1.5s' }}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className="font-bold text-white">AI CONSENSUS</span>
            <span className="text-purple-300 font-bold">88% CONF</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Monte Carlo 80% Range Verified</div>
        </div>

        {/* Main Content */}
        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>NEXORA QUANT ENGINE v3.4 • PRODUCTION-READY</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.15]">
            Next-Generation Market Intelligence.{' '}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent">
              Built for Institutional Alpha.
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed font-sans">
            Real-time Indian & global market data feeds, live F&O option chains with Black-Scholes Greeks, walk-forward algorithmic ML models, and grounded AI copilot reasoning.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
            <button
              onClick={() => setActivePage('dashboard')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-sm shadow-lg shadow-blue-500/25 flex items-center gap-2.5 transition-all group cursor-pointer"
            >
              <Terminal className="w-4 h-4 text-cyan-300" />
              <span>Launch Live Terminal</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => setActivePage('options')}
              className="px-5 py-3.5 rounded-xl bg-[#141B2A] hover:bg-[#1A2337] text-slate-200 font-semibold text-sm border border-white/[0.1] hover:border-cyan-500/40 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>F&O Option Chains</span>
            </button>

            <button
              onClick={() => setActivePage('analyst')}
              className="px-5 py-3.5 rounded-xl bg-[#10141E] hover:bg-[#151B28] text-purple-300 font-semibold text-sm border border-purple-500/30 hover:border-purple-500/60 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4 text-purple-400" />
              <span>AI Market Copilot</span>
            </button>
          </div>
        </div>

        {/* Live Market Ribbon & Data Stream Preview */}
        <div className="mt-14 pt-8 border-t border-white/[0.08] space-y-4 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-white">LIVE BENCHMARKS</span>
              <span className="text-slate-500">• 100ms TICK RESOLUTION</span>
            </div>

            <DataFlowStream fromLabel="TICK FEED" toLabel="TERMINAL" rate="1.2M/s" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {featuredStocks.map((stock) => {
              const isBull = stock.signal !== 'BEARISH' && (stock.changePercent ?? 0) >= 0;
              const points = stock.sparkline || [100, 102, 101, 104, 106];

              return (
                <motion.div
                  key={stock.symbol}
                  onClick={() => handleStockClick(stock.symbol)}
                  whileHover={{ y: -3, transition: { duration: 0.15 } }}
                  className="bg-[#10141E]/95 hover:bg-[#151B28] border border-white/[0.08] hover:border-blue-500/40 rounded-2xl p-4 cursor-pointer transition-all duration-200 group flex flex-col justify-between shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white text-base group-hover:text-blue-400 transition-colors">
                        {stock.symbol}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 font-mono">
                        {stock.exchange || 'INDEX'}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isBull
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      AI: {stock.signal || (isBull ? 'BULLISH' : 'BEARISH')}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-mono font-bold text-white text-lg font-tabular">
                      ₹{(stock.price ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className={`font-mono text-xs font-semibold ${isBull ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isBull ? '+' : ''}{(stock.changePercent ?? 0).toFixed(2)}%
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-mono">
                      Conf: {stock.score || 85}%
                    </span>
                    <div className="w-16 h-5">
                      <Sparkline data={points} width={64} height={20} isPositive={isBull} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. THE FLOW VISUALIZER PIPELINE */}
      <DataPipelineFlow />

      {/* 3. QUANTITATIVE CAPABILITIES & PLATFORM MODULES */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Institutional Infrastructure & Tooling
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Engineered with walk-forward temporal splitting, risk-neutral Greeks estimation, and low-latency execution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1 */}
          <motion.div
            onClick={() => setActivePage('models')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0E131F]/90 border border-white/[0.08] hover:border-blue-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Walk-Forward ML Arena</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compare Gradient Boosted Trees (XGBoost), LSTM Temporal Networks, Random Forests, and Ridge regressors with live confusion matrix and RMSE metrics.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-blue-400 font-semibold group-hover:underline">
              Enter Model Arena <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>

          {/* Card 2 */}
          <motion.div
            onClick={() => setActivePage('options')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0E131F]/90 border border-white/[0.08] hover:border-cyan-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">F&O Option Chain Studio</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Full option chains with real-time Black-Scholes Greeks (Delta, Gamma, Theta, Vega), Put-Call Ratio (PCR), and Max Pain level discovery.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-cyan-400 font-semibold group-hover:underline">
              Open Option Chain <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>

          {/* Card 3 */}
          <motion.div
            onClick={() => setActivePage('backtest')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0E131F]/90 border border-white/[0.08] hover:border-purple-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Algorithmic Backtesting Lab</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Simulate quantitative trading strategies with customizable capital, fee slippage, stop-loss parameters, max drawdown charts, and Sharpe/Sortino ratios.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-purple-400 font-semibold group-hover:underline">
              Test Strategies <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
