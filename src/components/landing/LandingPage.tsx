import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { CinematicHero } from './CinematicHero';
import { SignatureDataFlow } from '../common/SignatureDataFlow';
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

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('dashboard');
  };

  return (
    <div className="space-y-16 py-4 max-w-7xl mx-auto px-2 sm:px-4">
      {/* 1. CINEMATIC HERO SECTION */}
      <CinematicHero
        onExploreMarkets={() => setActivePage('market')}
        onViewLiveData={() => setActivePage('dashboard')}
        onSelectStock={handleStockClick}
      />

      {/* 2. SIGNATURE DATA-FLOW ANIMATION NETWORK */}
      <SignatureDataFlow />

      {/* 3. QUANTITATIVE CAPABILITIES & PLATFORM MODULES */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 text-xs font-mono font-bold tracking-wider uppercase mb-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>INSTITUTIONAL TOOLKIT</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            High-Performance Quantitative Tooling
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Engineered with strict walk-forward temporal splitting, risk-neutral Greeks estimation, and low-latency execution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1 */}
          <motion.div
            onClick={() => setActivePage('models')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0B0F17]/90 border border-white/[0.08] hover:border-blue-500/50 rounded-2xl p-6 space-y-3.5 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Walk-Forward ML Arena</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compare Gradient Boosted Trees (XGBoost), LSTM Temporal Networks, Random Forests, and Ridge regressors with live confusion matrix and RMSE metrics.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-blue-400 font-semibold group-hover:underline">
              Enter Model Arena <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>

          {/* Card 2 */}
          <motion.div
            onClick={() => setActivePage('options')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0B0F17]/90 border border-white/[0.08] hover:border-cyan-500/50 rounded-2xl p-6 space-y-3.5 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">F&O Option Chain Studio</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Full option chains with real-time Black-Scholes Greeks (Delta, Gamma, Theta, Vega), Put-Call Ratio (PCR), and Max Pain level discovery.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-cyan-400 font-semibold group-hover:underline">
              Open Option Chain <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>

          {/* Card 3 */}
          <motion.div
            onClick={() => setActivePage('backtest')}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="bg-[#0B0F17]/90 border border-white/[0.08] hover:border-purple-500/50 rounded-2xl p-6 space-y-3.5 cursor-pointer transition-all group shadow-xl"
          >
            <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Algorithmic Backtesting Lab</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Simulate quantitative trading strategies with customizable capital, fee slippage, stop-loss parameters, max drawdown charts, and Sharpe/Sortino ratios.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-purple-400 font-semibold group-hover:underline">
              Test Strategies <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
