import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  SlidersHorizontal,
  Cpu,
  Zap,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { setActivePage, setSelectedSymbol } = useApp();

  const featuredStocks = [
    { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 132.85, change: '+3.47%', signal: 'Bullish', score: 88 },
    { symbol: 'AAPL', name: 'Apple Inc.', price: 228.40, change: '+0.84%', signal: 'Bullish', score: 76 },
    { symbol: 'TSLA', name: 'Tesla, Inc.', price: 218.60, change: '-2.15%', signal: 'Bearish', score: 64 },
    { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2985.40, change: '+1.22%', signal: 'Bullish', score: 81 },
  ];

  const handleStockClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActivePage('predictor');
  };

  return (
    <div className="space-y-14 py-6">
      {/* HERO SECTION */}
      <section className="relative rounded-2xl bg-surface border border-hairline p-8 sm:p-12 lg:p-16 overflow-hidden">
        {/* Subtle Warm Sovereign Top Horizon Illumination */}
        <div
          className="absolute inset-x-0 top-0 h-px pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent 10%, var(--accent-primary) 50%, transparent 90%)',
            opacity: 0.45,
          }}
        />

        <div className="max-w-3xl mx-auto text-center space-y-6 relative z-10">
          <p className="text-xs font-medium tracking-wide text-accent">
            Institutional Market Intelligence · Real-Time Equities, Derivatives & Quantitative Models
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-ink tracking-tight leading-[1.08]">
            See the Market.{' '}
            <span className="text-accent">Understand the Signal.</span>
          </h1>

          <p className="text-base sm:text-lg text-ink-secondary max-w-2xl mx-auto leading-relaxed">
            Enterprise-grade stock intelligence combining walk-forward machine learning ensembles, real-time technical indicators, backtesting labs, and explainable AI market diagnostics.
          </p>

          {/* Primary + Secondary Actions (Single Dominant Primary CTA) */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setActivePage('predictor')}
              className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-accent-contrast font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer group whitespace-nowrap"
            >
              <span>Open Market Terminal</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={() => setActivePage('backtest')}
              className="px-5 py-3 rounded-lg bg-inset hover:bg-elevated text-ink font-medium text-sm border border-hairline hover:border-hairline-strong flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 text-accent" />
              <span>Launch Backtest Lab</span>
            </button>

            <button
              onClick={() => setActivePage('analyst')}
              className="px-5 py-3 rounded-lg bg-transparent hover:bg-elevated text-ai font-medium text-sm border border-ai/35 hover:border-ai flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              <span>Ask AI Analyst</span>
            </button>
          </div>
        </div>

        {/* Featured Securities Live Strip (Single-Elevation Hairline Grid) */}
        <div className="mt-12 pt-8 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredStocks.map((stock) => {
            const isBull = stock.signal === 'Bullish';
            return (
              <button
                key={stock.symbol}
                onClick={() => handleStockClick(stock.symbol)}
                className="bg-inset hover:bg-elevated border border-hairline hover:border-accent/50 rounded-xl p-4 cursor-pointer transition-colors duration-150 group text-left flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-ink text-base group-hover:text-accent transition-colors">
                    {stock.symbol}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isBull ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {stock.signal}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono font-bold text-ink text-lg tabular-nums">
                    ₹{(stock.price ?? 0).toFixed(2)}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isBull ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {stock.change}
                  </span>
                </div>

                <div className="mt-2.5 pt-2.5 border-t border-hairline text-xs text-ink-muted flex items-center justify-between">
                  <span className="truncate">
                    {stock.name} · <span className="font-mono tabular-nums">{stock.score}%</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent shrink-0 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* CORE CAPABILITIES GRID */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Architecture & Quantitative Capabilities
          </h2>
          <p className="text-sm text-ink-secondary">
            Engineered with strict walk-forward temporal splitting and explainable feature ranking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <button
            onClick={() => setActivePage('models')}
            className="bg-surface border border-hairline hover:border-accent/60 rounded-xl p-6 space-y-3.5 cursor-pointer transition-colors group text-left"
          >
            <div className="w-10 h-10 rounded-lg bg-accent/12 text-accent flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-ink text-base">
              01. Walk-Forward ML Models
            </h3>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              Compare Gradient Boosted Trees, LSTM Temporal Networks, Random Forests, and Ridge regressors with live confusion matrices and RMSE diagnostics.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-accent font-semibold group-hover:underline underline-offset-4">
              Enter Model Arena <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Card 2 */}
          <button
            onClick={() => setActivePage('backtest')}
            className="bg-surface border border-hairline hover:border-accent/60 rounded-xl p-6 space-y-3.5 cursor-pointer transition-colors group text-left"
          >
            <div className="w-10 h-10 rounded-lg bg-ai/12 text-ai flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-ink text-base">
              02. Algorithmic Backtesting Lab
            </h3>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              Simulate quantitative trading strategies with customizable capital, fee slippage, stop-loss rules, max drawdown curves, and Sharpe ratios.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-ai font-semibold group-hover:underline underline-offset-4">
              Test Strategies <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Card 3 */}
          <button
            onClick={() => setActivePage('analyst')}
            className="bg-surface border border-hairline hover:border-accent/60 rounded-xl p-6 space-y-3.5 cursor-pointer transition-colors group text-left"
          >
            <div className="w-10 h-10 rounded-lg bg-accent/12 text-accent flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-ink text-base">
              03. AI Research Analyst
            </h3>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              Multi-turn conversational assistant with live stock context injection, technical indicator diagnosis, and grounded market research.
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs text-accent font-semibold group-hover:underline underline-offset-4">
              Start Conversation <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};
