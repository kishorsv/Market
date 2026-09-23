import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Brain,
  TrendingUp,
  SlidersHorizontal,
  Activity,
  Cpu,
  ShieldCheck,
  Zap,
  ArrowRight,
  BarChart3,
  Layers,
  Sparkles,
  ChevronRight,
  Globe2,
  Lock,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { setActivePage, setSelectedSymbol } = useApp();

  const featuredStocks = [
    { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 132.85, change: '+3.47%', signal: 'BULLISH', score: 88 },
    { symbol: 'AAPL', name: 'Apple Inc.', price: 228.40, change: '+0.84%', signal: 'BULLISH', score: 76 },
    { symbol: 'TSLA', name: 'Tesla, Inc.', price: 218.60, change: '-2.15%', signal: 'BEARISH', score: 64 },
    { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2985.40, change: '+1.22%', signal: 'BULLISH', score: 81 },
  ];

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  return (
    <div className="space-y-16 py-8">
      {/* HERO SECTION */}
      <div className="relative rounded-3xl bg-gradient-to-b from-neutral-900 via-neutral-900/90 to-neutral-950 border border-neutral-800 p-8 sm:p-12 lg:p-16 overflow-hidden shadow-2xl">
        {/* Ambient Glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-600/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>NEXORA QUANT ENGINE v3.4 ONLINE</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight">
            See the Market.{' '}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              Understand the Signal.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-neutral-300 max-w-2xl mx-auto leading-relaxed">
            Enterprise-grade stock intelligence combining walk-forward machine learning ensembles, real-time technical indicators, backtesting labs, and explainable AI market diagnostics.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={() => setActivePage('predictor')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all group"
            >
              <span>Explore AI Stock Predictor</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => setActivePage('backtest')}
              className="px-6 py-3.5 rounded-xl bg-neutral-800/90 hover:bg-neutral-800 text-neutral-200 font-semibold text-sm border border-neutral-700 flex items-center gap-2 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-400" />
              <span>Launch Backtest Lab</span>
            </button>

            <button
              onClick={() => setActivePage('analyst')}
              className="px-6 py-3.5 rounded-xl bg-neutral-950 hover:bg-neutral-900 text-cyan-400 font-semibold text-sm border border-cyan-500/30 flex items-center gap-2 transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span>Chat with AI Analyst</span>
            </button>
          </div>
        </div>

        {/* Featured Securities Live Grid */}
        <div className="mt-12 pt-8 border-t border-neutral-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredStocks.map((stock) => {
            const isBull = stock.signal === 'BULLISH';
            return (
              <div
                key={stock.symbol}
                onClick={() => handleStockClick(stock.symbol)}
                className="bg-neutral-950/70 hover:bg-neutral-800/80 border border-neutral-800 rounded-2xl p-4 cursor-pointer transition-all duration-200 group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-white text-base group-hover:text-blue-400 transition-colors">
                      {stock.symbol}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                      EQUITY
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isBull
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    AI: {stock.signal}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-mono font-bold text-white text-lg">
                    ₹{(stock.price ?? 0).toFixed(2)}
                  </span>
                  <span className={`font-mono text-xs font-semibold ${isBull ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {stock.change}
                  </span>
                </div>

                <div className="mt-2 text-[11px] text-neutral-400 flex items-center justify-between">
                  <span>Confidence: {stock.score}%</span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CORE CAPABILITIES GRID */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Architecture & Quantitative Capabilities
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400">
            Engineered with strict walk-forward temporal splitting and explainable AI feature ranking
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div
            onClick={() => setActivePage('models')}
            className="bg-neutral-900 border border-neutral-800 hover:border-blue-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Walk-Forward ML Models</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Compare Gradient Boosted Trees (XGBoost), LSTM Temporal Networks, Random Forests, and Linear Ridge regressors with live confusion matrix and RMSE metrics.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-blue-400 font-semibold group-hover:underline">
              Enter Model Arena <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          {/* Card 2 */}
          <div
            onClick={() => setActivePage('backtest')}
            className="bg-neutral-900 border border-neutral-800 hover:border-cyan-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Algorithmic Backtesting Lab</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Simulate quantitative trading strategies with customizable capital, fee slippage, stop-loss parameters, max drawdown charts, and Sharpe/Sortino ratios.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-cyan-400 font-semibold group-hover:underline">
              Test Strategies <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          {/* Card 3 */}
          <div
            onClick={() => setActivePage('analyst')}
            className="bg-neutral-900 border border-neutral-800 hover:border-indigo-500/50 rounded-2xl p-6 space-y-3 cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">NEXORA AI Research Analyst</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Multi-turn conversational assistant with Gemini reasoning, dynamic stock context injection, live technical chart diagnosis, and Search Grounding.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-indigo-400 font-semibold group-hover:underline">
              Start Conversation <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
