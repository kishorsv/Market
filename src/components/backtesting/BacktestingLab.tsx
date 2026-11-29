import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { BacktestConfig, BacktestResult, BacktestStrategy } from '../../types/stock';
import {
  SlidersHorizontal,
  Play,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  BarChart3,
  Percent,
  DollarSign,
  Award,
  Clock,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export const BacktestingLab: React.FC = () => {
  const { selectedSymbol, addNotification } = useApp();

  const [strategy, setStrategy] = useState<BacktestStrategy>('ai_directional');
  const [initialCapital, setInitialCapital] = useState<number>(10000);
  const [tradeFeePercent, setTradeFeePercent] = useState<number>(0.1);
  const [stopLossPercent, setStopLossPercent] = useState<number>(5);
  const [takeProfitPercent, setTakeProfitPercent] = useState<number>(15);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [result, setResult] = useState<BacktestResult | null>(null);

  const runSimulation = async () => {
    setIsRunning(true);
    try {
      const config: BacktestConfig = {
        symbol: selectedSymbol,
        strategy,
        startDate: '2023-01-01',
        endDate: new Date().toISOString().split('T')[0],
        initialCapital,
        tradeFeePercent,
        stopLossPercent: stopLossPercent > 0 ? stopLossPercent : undefined,
        takeProfitPercent: takeProfitPercent > 0 ? takeProfitPercent : undefined,
      };

      const res = await api.runBacktest(config);
      setResult(res);
      addNotification('success', 'Backtest Complete', `Executed ${res.totalTrades} simulation trades for ${selectedSymbol}.`);
    } catch (err: any) {
      console.error('Backtest failure:', err);
      addNotification('error', 'Execution Error', 'Failed to run strategy backtest.');
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [selectedSymbol]);

  const strategiesList: { id: BacktestStrategy; name: string; desc: string }[] = [
    {
      id: 'ai_directional',
      name: 'NEXORA AI Trend Model',
      desc: 'Enters long positions when machine learning probability is Bullish with momentum confirmation.',
    },
    {
      id: 'rsi_momentum',
      name: 'RSI Reversal & Momentum',
      desc: 'Buys when RSI breaks above 35 oversold zone; exits when RSI tests 70 overbought.',
    },
    {
      id: 'macd_crossover',
      name: 'MACD Signal Line Cross',
      desc: 'Enters on bullish histogram expansion above zero, exits on momentum reversal.',
    },
    {
      id: 'bollinger_breakout',
      name: 'Bollinger Band Squeeze',
      desc: 'Buys upon lower band support touches and exits near upper standard deviation envelope.',
    },
    {
      id: 'buy_and_hold',
      name: 'Buy & Hold Baseline',
      desc: 'Buys asset on day one and holds across entire chronological evaluation period.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-black text-ink">Algorithmic Backtesting Lab</h1>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Historical simulation engine for <span className="text-blue-400 font-mono font-bold">{selectedSymbol}</span> with slippage, stop-losses, and performance attribution.
            </p>
          </div>

          <button
            onClick={runSimulation}
            disabled={isRunning}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all"
          >
            <Play className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Simulating Trades...' : 'Run Simulation'}</span>
          </button>
        </div>
      </div>

      {/* Control Grid & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Strategy Selector */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
            1. Select Algorithmic Strategy
          </h2>
          <div className="space-y-2.5">
            {strategiesList.map((s) => (
              <div
                key={s.id}
                onClick={() => setStrategy(s.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  strategy === s.id
                    ? 'bg-blue-600/15 border-blue-500/60 shadow-inner'
                    : 'bg-neutral-950/60 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink text-xs">{s.name}</span>
                  {strategy === s.id && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                </div>
                <p className="text-[11px] text-neutral-400 mt-1 leading-snug">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Middle: Parameter Sliders */}
        <div className="lg:col-span-2 bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-5">
          <h2 className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
            2. Execution & Risk Parameters
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            {/* Initial Capital */}
            <div className="space-y-2 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Starting Portfolio Capital</span>
                <span className="font-mono font-bold text-ink">${(initialCapital ?? 0).toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="1000"
                max="100000"
                step="1000"
                value={initialCapital}
                onChange={(e) => setInitialCapital(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                <span>$1,000</span>
                <span>$50,000</span>
                <span>$100,000</span>
              </div>
            </div>

            {/* Trading Fee */}
            <div className="space-y-2 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Commission & Slippage Fee</span>
                <span className="font-mono font-bold text-ink">{tradeFeePercent}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.05"
                value={tradeFeePercent}
                onChange={(e) => setTradeFeePercent(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                <span>0.0% (Zero)</span>
                <span>0.25%</span>
                <span>0.5% (High)</span>
              </div>
            </div>

            {/* Stop-Loss % */}
            <div className="space-y-2 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Stop-Loss Cutoff</span>
                <span className="font-mono font-bold text-rose-400">
                  {stopLossPercent > 0 ? `-${stopLossPercent}%` : 'Disabled'}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="20"
                step="1"
                value={stopLossPercent}
                onChange={(e) => setStopLossPercent(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                <span>Off</span>
                <span>-10%</span>
                <span>-20%</span>
              </div>
            </div>

            {/* Take-Profit % */}
            <div className="space-y-2 bg-neutral-950/60 p-4 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Take-Profit Target</span>
                <span className="font-mono font-bold text-emerald-400">
                  {takeProfitPercent > 0 ? `+${takeProfitPercent}%` : 'Disabled'}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                step="2"
                value={takeProfitPercent}
                onChange={(e) => setTakeProfitPercent(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                <span>Off</span>
                <span>+25%</span>
                <span>+50%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results Dashboard */}
      {result && (
        <div className="space-y-6">
          {/* Key Metric Scorecards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Total Return */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Strategy Return</span>
              <div
                className={`text-xl sm:text-2xl font-black font-mono ${
                  result.totalReturnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {result.totalReturnPercent >= 0 ? '+' : ''}
                {result.totalReturnPercent}%
              </div>
              <span className="text-[10px] text-neutral-400 font-mono">
                ${(result.finalCapital ?? 0).toLocaleString()} final
              </span>
            </div>

            {/* Benchmark Return */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Benchmark Return</span>
              <div
                className={`text-xl sm:text-2xl font-black font-mono ${
                  result.benchmarkReturnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {result.benchmarkReturnPercent >= 0 ? '+' : ''}
                {result.benchmarkReturnPercent}%
              </div>
              <span className="text-[10px] text-neutral-400">Buy & Hold Reference</span>
            </div>

            {/* Max Drawdown */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Max Drawdown</span>
              <div className="text-xl sm:text-2xl font-black text-rose-400 font-mono">
                -{result.maxDrawdownPercent}%
              </div>
              <span className="text-[10px] text-neutral-400">Peak-to-trough drop</span>
            </div>

            {/* Sharpe Ratio */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Sharpe Ratio</span>
              <div className="text-xl sm:text-2xl font-black text-ink font-mono">
                {result.sharpeRatio.toFixed(2)}
              </div>
              <span className="text-[10px] text-neutral-400">Risk-adjusted return</span>
            </div>

            {/* Win Rate */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Win Rate %</span>
              <div className="text-xl sm:text-2xl font-black text-blue-400 font-mono">
                {result.winRatePercent}%
              </div>
              <span className="text-[10px] text-neutral-400 font-mono">
                {result.winningTrades}W / {result.losingTrades}L
              </span>
            </div>

            {/* Profit Factor */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Profit Factor</span>
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
                {result.profitFactor.toFixed(2)}x
              </div>
              <span className="text-[10px] text-neutral-400">Gross Win / Gross Loss</span>
            </div>
          </div>

          {/* Equity Curve SVG Visualizer */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-3">
              <h3 className="font-bold text-ink text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                Portfolio Equity Curve vs Benchmark
              </h3>
              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-blue-400">
                  <span className="w-3 h-0.5 bg-blue-500"></span> Strategy Equity
                </span>
                <span className="flex items-center gap-1.5 text-neutral-400">
                  <span className="w-3 h-0.5 bg-neutral-600"></span> Benchmark Equity
                </span>
              </div>
            </div>

            {/* SVG Curve */}
            <div className="w-full bg-neutral-950 p-3 rounded-xl border border-neutral-800/80 overflow-hidden">
              <svg viewBox="0 0 800 200" className="w-full h-48 block" preserveAspectRatio="none">
                {/* Calculate min and max of equity points */}
                {(() => {
                  const pts = result.equityCurve;
                  if (pts.length === 0) return null;
                  const allVals = pts.flatMap((p) => [p.portfolioValue, p.benchmarkValue]);
                  const min = Math.min(...allVals) * 0.95;
                  const max = Math.max(...allVals) * 1.05;

                  const getX = (i: number) => (i / (pts.length - 1)) * 760 + 20;
                  const getY = (v: number) => 180 - ((v - min) / (max - min || 1)) * 160;

                  const stratPath = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.portfolioValue).toFixed(1)}`)
                    .join(' ');

                  const benchPath = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.benchmarkValue).toFixed(1)}`)
                    .join(' ');

                  return (
                    <g>
                      {/* Grid */}
                      <line x1="20" y1="20" x2="780" y2="20" stroke="var(--border-color)" strokeDasharray="3 3" />
                      <line x1="20" y1="100" x2="780" y2="100" stroke="var(--border-color)" strokeDasharray="3 3" />
                      <line x1="20" y1="180" x2="780" y2="180" stroke="var(--border-color)" strokeDasharray="3 3" />

                      {/* Benchmark Line */}
                      <path d={benchPath} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 2" />

                      {/* Strategy Line */}
                      <path d={stratPath} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5" />
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Trade Execution Audit Log Table */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-ink text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Detailed Execution Log ({result.trades.length} Orders)
              </span>
              <span className="text-xs text-neutral-400 font-normal">Chronological order list</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
                  <tr>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Action</th>
                    <th className="p-2.5">Price</th>
                    <th className="p-2.5">Shares</th>
                    <th className="p-2.5">Gross Amount</th>
                    <th className="p-2.5">Fee</th>
                    <th className="p-2.5">PnL</th>
                    <th className="p-2.5">Return %</th>
                    <th className="p-2.5">Execution Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 font-mono">
                  {result.trades.slice(-15).reverse().map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="p-2.5 text-neutral-300">{t.date}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.type === 'BUY'
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td className="p-2.5 text-ink">${t.price.toFixed(2)}</td>
                      <td className="p-2.5 text-neutral-300">{t.shares}</td>
                      <td className="p-2.5 text-neutral-300">${(t.amount ?? 0).toLocaleString()}</td>
                      <td className="p-2.5 text-neutral-500">${t.fee.toFixed(2)}</td>
                      <td className="p-2.5">
                        {t.pnl !== undefined ? (
                          <span className={t.pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                            {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-neutral-600">-</span>
                        )}
                      </td>
                      <td className="p-2.5">
                        {t.returnPercent !== undefined ? (
                          <span className={t.returnPercent >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                            {t.returnPercent >= 0 ? '+' : ''}{t.returnPercent}%
                          </span>
                        ) : (
                          <span className="text-neutral-600">-</span>
                        )}
                      </td>
                      <td className="p-2.5 text-neutral-400 font-sans text-[11px] truncate max-w-[200px]">
                        {t.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
