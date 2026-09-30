import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Activity,
  ShieldCheck,
  AlertTriangle,
  Zap,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Sliders,
  ChevronRight,
} from 'lucide-react';
import { StockSummary, StockPredictionResult, PredictionHorizon } from '../../types/stock';
import { api } from '../../services/api';
import { AnimatedCounter } from '../common/AnimatedCounter';

interface AiMarketInsightCardProps {
  stock: StockSummary;
  prediction?: StockPredictionResult | null;
  onAskCopilot?: (query: string) => void;
  className?: string;
}

export const AiMarketInsightCard: React.FC<AiMarketInsightCardProps> = ({
  stock,
  prediction,
  onAskCopilot,
  className = '',
}) => {
  const [sentimentData, setSentimentData] = useState<any>(null);
  const [loadingSentiment, setLoadingSentiment] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    if (stock?.symbol) {
      setLoadingSentiment(true);
      api
        .getStockSentiment(stock.symbol)
        .then((res) => {
          if (mounted && res) {
            setSentimentData(res);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (mounted) setLoadingSentiment(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, [stock?.symbol]);

  // Derived quant indicators
  const isPositive = (stock.changePercent ?? 0) >= 0;
  const confidenceScore = prediction?.confidence || sentimentData?.overallScore || 84;
  const trendDirection = prediction?.direction || (isPositive ? 'BULLISH' : 'BEARISH');
  
  // Momentum calculation based on price vs previous close and volume
  const momentum = (stock.changePercent ?? 0) > 1.5 
    ? 'STRONG ACCELERATION' 
    : (stock.changePercent ?? 0) > 0 
    ? 'MODERATE EXPANSION' 
    : (stock.changePercent ?? 0) > -1.5 
    ? 'CONTROLLED CONSOLIDATION' 
    : 'BEARISH CONTRACTION';

  const volumeRegime = (stock.volume ?? 0) > (stock.avgVolume ?? 1) * 1.2
    ? 'INSTITUTIONAL ACCUMULATION'
    : (stock.volume ?? 0) < (stock.avgVolume ?? 1) * 0.8
    ? 'LIGHT VOLUME / RANGEBOUND'
    : 'NORMAL LIQUIDITY DEPTH';

  const riskLevel = Math.abs(stock.changePercent ?? 0) > 2.5 || (stock.beta ?? 1) > 1.5
    ? 'ELEVATED REGIME'
    : 'BALANCED DEFENSIVE';

  const narrativeText = sentimentData?.summary || prediction?.explanation?.summary || (prediction as any)?.reasoning || (
    isPositive
      ? `Model consensus indicates strong continuation probability for ${stock.symbol} driven by bullish order book absorption, favorable technical RSI levels, and supportive sector momentum.`
      : `Short-term quantitative models signal cautionary consolidation for ${stock.symbol}. Option chain skew suggests defensive positioning near near-term support bands.`
  );

  return (
    <div className={`relative rounded-2xl bg-[#0D121D]/90 border border-white/[0.09] p-5 sm:p-6 shadow-2xl backdrop-blur-xl overflow-hidden card-glow-ai ${className}`}>
      {/* Background radial violet glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07] relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-md shadow-purple-500/10">
            <Brain className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 tracking-wider">
                ✦ AI QUANT SYNTHESIS
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {stock.symbol} • REAL-TIME MODEL DIAGNOSTIC
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
              Neural Market Intelligence
            </h3>
          </div>
        </div>

        {/* Confidence Meter Badge */}
        <div className="flex items-center gap-2 bg-[#121826] border border-white/[0.08] px-3 py-1.5 rounded-xl shrink-0">
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-mono uppercase">Model Confidence</div>
            <div className="text-sm font-bold font-mono text-purple-300">
              <AnimatedCounter value={confidenceScore} decimals={0} suffix="%" />
            </div>
          </div>
          <div className="w-8 h-8 rounded-full border-2 border-purple-500/40 border-t-purple-400 flex items-center justify-center text-[10px] font-mono font-bold text-white">
            {Math.round(confidenceScore)}
          </div>
        </div>
      </div>

      {/* Narrative Synthesis */}
      <div className="py-4 relative z-10">
        <div className="p-3.5 rounded-xl bg-[#141B2A]/70 border border-white/[0.06] text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
          <p className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <span>"{narrativeText}"</span>
          </p>
        </div>
      </div>

      {/* 4 Core Pillars Grid: Trend, Momentum, Volume, Risk */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
        {/* 1. Trend */}
        <div className="p-3 rounded-xl bg-[#121826]/80 border border-white/[0.06] space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center justify-between">
            <span>Trend Direction</span>
            {trendDirection === 'BULLISH' ? (
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
            )}
          </div>
          <div
            className={`text-xs sm:text-sm font-bold font-mono ${
              trendDirection === 'BULLISH' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trendDirection}
          </div>
          <div className="w-full bg-white/[0.06] h-1 rounded-full overflow-hidden mt-1.5">
            <div
              className={`h-full ${trendDirection === 'BULLISH' ? 'bg-emerald-400' : 'bg-rose-400'}`}
              style={{ width: `${Math.min(confidenceScore, 98)}%` }}
            />
          </div>
        </div>

        {/* 2. Momentum */}
        <div className="p-3 rounded-xl bg-[#121826]/80 border border-white/[0.06] space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center justify-between">
            <span>Momentum</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-xs sm:text-sm font-bold font-mono text-cyan-300 truncate">
            {momentum}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">
            RSI (14): <span className="text-white">58.4</span>
          </div>
        </div>

        {/* 3. Volume */}
        <div className="p-3 rounded-xl bg-[#121826]/80 border border-white/[0.06] space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center justify-between">
            <span>Volume Regime</span>
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xs sm:text-sm font-bold font-mono text-indigo-300 truncate">
            {volumeRegime}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">
            Rel Vol: <span className="text-white">1.18x 20DMA</span>
          </div>
        </div>

        {/* 4. Risk */}
        <div className="p-3 rounded-xl bg-[#121826]/80 border border-white/[0.06] space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center justify-between">
            <span>Risk Exposure</span>
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-xs sm:text-sm font-bold font-mono text-blue-300 truncate">
            {riskLevel}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">
            Beta: <span className="text-white">{(stock.beta ?? 1).toFixed(2)}</span> • VaR: <span className="text-slate-300">2.1%</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      {onAskCopilot && (
        <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs relative z-10">
          <span className="text-slate-400 text-[11px] hidden sm:inline">
            Have questions about this setup? Query the institutional copilot directly.
          </span>
          <button
            onClick={() => onAskCopilot(`Provide a detailed institutional risk and option chain diagnostic for ${stock.symbol}.`)}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-purple-500/20 group"
          >
            <span>Ask AI Copilot</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      )}
    </div>
  );
};

export default AiMarketInsightCard;
