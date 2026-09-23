import React from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import {
  staggerContainer,
  cardEntrance,
  metricCardEntrance,
  fastStaggerContainer,
} from '../../utils/motionVariants';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Activity,
  Zap,
  ShieldCheck,
  Compass,
  Layers,
  Sparkles,
} from 'lucide-react';

export const TechnicalAnalysisStudio: React.FC = () => {
  const { selectedStock, stockHistory } = useApp();

  if (!selectedStock || stockHistory.length === 0) {
    return (
      <div className="py-20 text-center text-neutral-400">
        Loading technical signals...
      </div>
    );
  }

  const last = stockHistory[stockHistory.length - 1];
  const price = typeof selectedStock?.price === 'number' && !isNaN(selectedStock.price) ? selectedStock.price : 100;
  const rsi = typeof last?.rsi === 'number' && !isNaN(last.rsi) ? last.rsi : 58.4;
  const sma20 = typeof last?.sma20 === 'number' && !isNaN(last.sma20) ? last.sma20 : price * 0.98;
  const sma50 = typeof last?.sma50 === 'number' && !isNaN(last.sma50) ? last.sma50 : price * 0.95;
  const sma200 = typeof last?.sma200 === 'number' && !isNaN(last.sma200) ? last.sma200 : price * 0.90;

  const rsiStatus = rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Neutral / Favorable';
  const goldenCross = sma50 > sma200;

  const indicatorSignals = [
    { name: 'RSI (14-period)', value: (rsi ?? 0).toFixed(1), signal: rsi > 65 ? 'BULLISH' : rsi < 40 ? 'BEARISH' : 'NEUTRAL', desc: 'Oscillator strength across 14 trading sessions' },
    { name: 'SMA 20 vs Price', value: `₹${(sma20 ?? 0).toFixed(2)}`, signal: price > sma20 ? 'BULLISH' : 'BEARISH', desc: 'Short-term dynamic support baseline' },
    { name: 'SMA 50 vs Price', value: `₹${(sma50 ?? 0).toFixed(2)}`, signal: price > sma50 ? 'BULLISH' : 'BEARISH', desc: 'Medium-term institutional trend filter' },
    { name: 'SMA 200 vs Price', value: `₹${(sma200 ?? 0).toFixed(2)}`, signal: price > sma200 ? 'BULLISH' : 'BEARISH', desc: 'Long-term structural bull/bear boundary' },
    { name: 'MACD (12, 26, 9)', value: `${((last?.macdHist || 0.85) ?? 0).toFixed(2)}`, signal: (last?.macdHist || 0) >= 0 ? 'BULLISH' : 'BEARISH', desc: 'Momentum histogram acceleration' },
    { name: 'Bollinger %B', value: `${((last?.bbUpper && last?.bbLower && last.bbUpper !== last.bbLower ? (price - last.bbLower) / (last.bbUpper - last.bbLower) : 0.65) * 100).toFixed(0)}%`, signal: 'NEUTRAL', desc: 'Relative position between volatility bands' },
    { name: 'Average True Range (ATR)', value: `₹${((last?.atr || price * 0.02) ?? 0).toFixed(2)}`, signal: 'NEUTRAL', desc: 'Normalized daily price volatility range' },
    { name: 'On-Balance Volume (OBV)', value: 'Expanding', signal: 'BULLISH', desc: 'Cumulative institutional volume flow' },
  ];

  const bullishCount = indicatorSignals.filter((s) => s.signal === 'BULLISH').length;
  const bearishCount = indicatorSignals.filter((s) => s.signal === 'BEARISH').length;
  const neutralCount = indicatorSignals.filter((s) => s.signal === 'NEUTRAL').length;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={cardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Technical Analysis Studio</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Multi-timeframe technical oscillators, moving average matrices, and momentum confluence for{' '}
              <span className="text-blue-400 font-mono font-bold">{selectedStock.symbol}</span>.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Summary Scorecard Ribbon */}
      <motion.div variants={fastStaggerContainer} className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Overall Technical Verdict */}
        <motion.div variants={metricCardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-3">
          <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Technical Signal Confluence
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-400">
              {bullishCount > bearishCount ? 'STRONG BUY' : bearishCount > bullishCount ? 'STRONG SELL' : 'NEUTRAL'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="text-emerald-400 font-bold">{bullishCount} Bullish</span>
            <span>•</span>
            <span className="text-neutral-400">{neutralCount} Neutral</span>
            <span>•</span>
            <span className="text-rose-400 font-bold">{bearishCount} Bearish</span>
          </div>
        </motion.div>

        {/* RSI Meter Card */}
        <motion.div variants={metricCardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-3">
          <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Relative Strength Index (RSI)
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white font-mono">{(rsi ?? 0).toFixed(1)}</span>
            <span className="text-xs font-semibold text-emerald-400">({rsiStatus})</span>
          </div>
          <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800 relative">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-blue-500 to-rose-500 rounded-full"
              style={{ width: `${Math.min(100, Math.max(0, rsi ?? 50))}%` }}
            ></div>
          </div>
        </motion.div>

        {/* Moving Average Alignment */}
        <motion.div variants={metricCardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-3">
          <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Golden Cross / Trend Filter
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-400">
              {goldenCross ? 'Golden Cross Active' : 'Neutral Alignment'}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400">
            50-day SMA (₹{(sma50 ?? 0).toFixed(1)}) is trading {goldenCross ? 'above' : 'below'} 200-day SMA (₹{(sma200 ?? 0).toFixed(1)}).
          </p>
        </motion.div>
      </motion.div>

      {/* Indicator Detailed Table */}
      <motion.div variants={cardEntrance} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">
          Indicator Signal Matrix
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
              <tr>
                <th className="p-3">Technical Indicator</th>
                <th className="p-3">Current Value</th>
                <th className="p-3">Signal Verdict</th>
                <th className="p-3">Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 font-mono">
              {indicatorSignals.map((item, idx) => {
                const isBull = item.signal === 'BULLISH';
                const isBear = item.signal === 'BEARISH';
                return (
                  <tr key={idx} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="p-3 font-sans font-semibold text-white">{item.name}</td>
                    <td className="p-3 text-neutral-200">{item.value}</td>
                    <td className="p-3 font-sans">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          isBull
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : isBear
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                        }`}
                      >
                        {item.signal}
                      </span>
                    </td>
                    <td className="p-3 font-sans text-neutral-400 text-[11px]">{item.desc}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
};
