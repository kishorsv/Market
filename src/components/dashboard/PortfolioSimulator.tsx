import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { PortfolioHoldingsTreemap } from './PortfolioHoldingsTreemap';
import {
  OrderSide,
  OrderType,
  StrategyTag,
  PaperPosition,
  PendingLimitOrder,
  PaperTradeRecord,
} from '../../types/stock';
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Zap,
  Shield,
  Target,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Sliders,
  Play,
  Pause,
  BarChart3,
  PieChart,
  Sparkles,
  Percent,
  X,
  ExternalLink,
  ChevronDown,
  Info,
} from 'lucide-react';

const STRATEGY_OPTIONS: { tag: StrategyTag; label: string; icon: string; desc: string }[] = [
  { tag: 'AI Model Signal', label: 'AI Model Signal', icon: '🤖', desc: 'Following ML price forecast targets (XGBoost/LSTM)' },
  { tag: 'Momentum Breakout', label: 'Momentum Breakout', icon: '🚀', desc: 'Trading 52-week or range high volume breakouts' },
  { tag: 'Mean Reversion', label: 'Mean Reversion', icon: '🔄', desc: 'Buying oversold RSI or lower Bollinger Band bounces' },
  { tag: 'Trend Following', label: 'Trend Following', icon: '📈', desc: 'Riding 20/50-day moving average continuations' },
  { tag: 'Earnings / Fundamental', label: 'Fundamental Play', icon: '📊', desc: 'Valuation discount, P/E skew, or earnings catalyst' },
  { tag: 'Discretionary', label: 'Discretionary', icon: '🧠', desc: 'Manual trader discretion & technical intuition' },
];

const POPULAR_TICKERS = [
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 132.85 },
  { symbol: 'AAPL', name: 'Apple Inc.', price: 228.40 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: 448.20 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 186.50 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 168.30 },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 214.50 },
  { symbol: 'META', name: 'Meta Platforms', price: 512.40 },
];

export const PortfolioSimulator: React.FC = () => {
  const {
    paperPortfolio,
    livePrices,
    selectedStock,
    setSelectedSymbol,
    executePaperTrade,
    closePaperPosition,
    updatePositionBrackets,
    cancelPendingOrder,
    resetPaperPortfolio,
    simulateMarketTick,
    isLiveTickerActive,
    setIsLiveTickerActive,
  } = useApp();

  // Active Tab: 'positions' | 'treemap' | 'order' | 'pending' | 'history' | 'analytics'
  const [activeTab, setActiveTab] = useState<'positions' | 'treemap' | 'order' | 'pending' | 'history' | 'analytics'>('positions');
  const [positionsViewMode, setPositionsViewMode] = useState<'table' | 'treemap'>('table');

  // Order Ticket State
  const [orderSymbol, setOrderSymbol] = useState<string>(selectedStock?.symbol || 'NVDA');
  const [orderSide, setOrderSide] = useState<OrderSide>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [orderShares, setOrderShares] = useState<string>('25');
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [useBrackets, setUseBrackets] = useState<boolean>(false);
  const [stopLossPrice, setStopLossPrice] = useState<string>('');
  const [takeProfitPrice, setTakeProfitPrice] = useState<string>('');
  const [strategyTag, setStrategyTag] = useState<StrategyTag>('AI Model Signal');
  const [tradeNotes, setTradeNotes] = useState<string>('');

  // Editing position brackets modal / inline state
  const [editingPosId, setEditingPosId] = useState<string | null>(null);
  const [editSl, setEditSl] = useState<string>('');
  const [editTp, setEditTp] = useState<string>('');

  // Reset confirmation dropdown
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState<boolean>(false);

  // Resolved current live price for order ticket symbol
  const currentLivePrice = useMemo(() => {
    const sym = orderSymbol.toUpperCase();
    if (livePrices[sym]?.price) return livePrices[sym].price;
    if (selectedStock && selectedStock.symbol === sym) return selectedStock.price;
    const popular = POPULAR_TICKERS.find((t) => t.symbol === sym);
    if (popular) return popular.price;
    return 150.0;
  }, [orderSymbol, livePrices, selectedStock]);

  // Sync order ticket default prices when symbol changes
  const handleSelectSymbol = (sym: string) => {
    setOrderSymbol(sym);
    const rawPrice = livePrices[sym]?.price || (selectedStock?.symbol === sym && selectedStock?.price ? selectedStock.price : 150.0);
    const p = typeof rawPrice === 'number' && !isNaN(rawPrice) && rawPrice > 0 ? rawPrice : 150.0;
    setLimitPrice(p.toFixed(2));
    if (useBrackets) {
      setStopLossPrice((p * 0.95).toFixed(2));
      setTakeProfitPrice((p * 1.10).toFixed(2));
    }
  };

  // Parsed shares
  const sharesNum = Math.max(1, parseInt(orderShares, 10) || 0);
  const effectivePrice = orderType === 'LIMIT' && parseFloat(limitPrice) > 0 ? parseFloat(limitPrice) : currentLivePrice;
  const estimatedTotal = sharesNum * effectivePrice;

  // Real-time valuation of all open positions
  const positionsValuation = useMemo(() => {
    let totalMarketValue = 0;
    let totalCostBasis = 0;
    let todayPnl = 0;

    const positions = paperPortfolio?.positions || [];
    const detailedPositions = positions.map((pos) => {
      const live = livePrices[pos.symbol];
      const rawPrice = live?.price ?? pos.averageEntryPrice;
      const curPrice = typeof rawPrice === 'number' && !isNaN(rawPrice) && rawPrice > 0 ? rawPrice : 150.0;
      const curValue = (pos.shares || 0) * curPrice;
      const cost = pos.totalCost || 0;
      const unrlPnl = curValue - cost;
      const unrlPnlPct = cost > 0 ? (unrlPnl / cost) * 100 : 0;
      const dayChange = live ? (pos.shares || 0) * (live.change || 0) : 0;

      totalMarketValue += curValue;
      totalCostBasis += cost;
      todayPnl += dayChange;

      return {
        ...pos,
        currentPrice: curPrice,
        currentValue: curValue,
        unrealizedPnl: unrlPnl,
        unrealizedPnlPercent: unrlPnlPct,
        todayChange: dayChange,
        tickDirection: live?.tickDirection || 'neutral',
      };
    });

    const cash = paperPortfolio?.cashBalance ?? 0;
    const initialCap = paperPortfolio?.initialCapital ?? 100000;
    const totalPortfolioEquity = cash + totalMarketValue;
    const totalUnrealizedPnl = totalMarketValue - totalCostBasis;
    const totalUnrealizedPnlPct = totalCostBasis > 0 ? (totalUnrealizedPnl / totalCostBasis) * 100 : 0;
    const totalReturnDollars = totalPortfolioEquity - initialCap;
    const totalReturnPercent =
      initialCap > 0 ? (totalReturnDollars / initialCap) * 100 : 0;

    return {
      detailedPositions,
      totalMarketValue,
      totalCostBasis,
      totalPortfolioEquity,
      totalUnrealizedPnl,
      totalUnrealizedPnlPct,
      todayPnl,
      totalReturnDollars,
      totalReturnPercent,
    };
  }, [paperPortfolio, livePrices]);

  // Strategy performance breakdown from trade history
  const strategyAnalytics = useMemo(() => {
    const tradeHistory = paperPortfolio?.tradeHistory || [];
    const records = tradeHistory.filter((t) => t.side === 'SELL' && t.realizedPnl !== undefined);
    const tagMap: Record<
      string,
      { totalTrades: number; winningTrades: number; grossProfit: number; grossLoss: number; netPnl: number }
    > = {};

    let totalClosedWins = 0;
    let totalGrossProfit = 0;
    let totalGrossLoss = 0;
    let bestTrade: PaperTradeRecord | null = null;
    let worstTrade: PaperTradeRecord | null = null;

    records.forEach((rec) => {
      const pnl = rec.realizedPnl || 0;
      const tag = rec.strategyTag || 'Discretionary';

      if (!tagMap[tag]) {
        tagMap[tag] = { totalTrades: 0, winningTrades: 0, grossProfit: 0, grossLoss: 0, netPnl: 0 };
      }

      tagMap[tag].totalTrades += 1;
      tagMap[tag].netPnl += pnl;

      if (pnl > 0) {
        tagMap[tag].winningTrades += 1;
        tagMap[tag].grossProfit += pnl;
        totalGrossProfit += pnl;
        totalClosedWins += 1;
      } else {
        tagMap[tag].grossLoss += Math.abs(pnl);
        totalGrossLoss += Math.abs(pnl);
      }

      if (!bestTrade || pnl > (bestTrade.realizedPnl || 0)) {
        bestTrade = rec;
      }
      if (!worstTrade || pnl < (worstTrade.realizedPnl || 0)) {
        worstTrade = rec;
      }
    });

    const totalTrades = records.length;
    const winRate = totalTrades > 0 ? (totalClosedWins / totalTrades) * 100 : 0;
    const profitFactor = totalGrossLoss > 0 ? totalGrossProfit / totalGrossLoss : totalGrossProfit > 0 ? 99.9 : 0;

    return {
      totalTrades,
      winRate,
      profitFactor,
      totalGrossProfit,
      totalGrossLoss,
      bestTrade,
      worstTrade,
      tagBreakdown: Object.entries(tagMap).map(([tag, data]) => ({
        tag,
        ...data,
        winRate: data.totalTrades > 0 ? (data.winningTrades / data.totalTrades) * 100 : 0,
      })),
    };
  }, [paperPortfolio.tradeHistory]);

  // Execute order submission
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const sym = orderSymbol.toUpperCase().trim();
    if (!sym) return;

    const shares = parseInt(orderShares, 10);
    if (!shares || shares <= 0) return;

    const parsedLimit = orderType === 'LIMIT' ? parseFloat(limitPrice) : undefined;
    const parsedSl = useBrackets && stopLossPrice ? parseFloat(stopLossPrice) : undefined;
    const parsedTp = useBrackets && takeProfitPrice ? parseFloat(takeProfitPrice) : undefined;

    const stockName =
      (selectedStock && selectedStock.symbol === sym ? selectedStock.name : null) ||
      POPULAR_TICKERS.find((t) => t.symbol === sym)?.name ||
      `${sym} Equity`;

    const res = executePaperTrade({
      symbol: sym,
      stockName,
      side: orderSide,
      orderType,
      shares,
      limitPrice: parsedLimit,
      stopLossPrice: parsedSl,
      takeProfitPrice: parsedTp,
      strategyTag,
      notes: tradeNotes.trim() || undefined,
    });

    if (res.success) {
      setTradeNotes('');
      setActiveTab('positions');
    }
  };

  // Sizing shortcut helper
  const handleSizingShortcut = (pct: number) => {
    const buyingPower = paperPortfolio.cashBalance;
    const maxAffordable = Math.floor((buyingPower * pct) / currentLivePrice);
    setOrderShares(Math.max(1, maxAffordable).toString());
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden transition-all">
      {/* Top Header & Simulation Controls */}
      <div className="p-5 sm:p-6 border-b border-neutral-800 bg-neutral-950/70">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    Portfolio Simulation & Paper Trading
                  </h2>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live Market Feeds
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Paper trade stocks in real time. Validate predictive ML forecasts and technical strategies with zero financial risk.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Simulation Ticker Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => simulateMarketTick()}
              title="Simulate stochastic price volatility across the entire market catalog"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-750 text-neutral-200 border border-neutral-700 flex items-center gap-1.5 transition-colors shadow-sm active:scale-95"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Simulate Market Tick</span>
            </button>

            <button
              onClick={() => setIsLiveTickerActive(!isLiveTickerActive)}
              title={isLiveTickerActive ? 'Pause real-time price updates' : 'Resume real-time price updates'}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                isLiveTickerActive
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-white'
              }`}
            >
              {isLiveTickerActive ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Auto-Tick ON</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Auto-Tick Paused</span>
                </>
              )}
            </button>

            {/* Reset Capital Menu */}
            <div className="relative">
              <button
                onClick={() => setIsResetConfirmOpen(!isResetConfirmOpen)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-750 text-neutral-300 border border-neutral-700 flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
                <span>Reset</span>
                <ChevronDown className="w-3 h-3 text-neutral-400" />
              </button>

              {isResetConfirmOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-neutral-750 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="text-[11px] font-bold text-neutral-400 px-2 py-1 uppercase tracking-wider">
                    Reset Portfolio Capital:
                  </div>
                  {[25000, 50000, 100000, 250000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => {
                        resetPaperPortfolio(amt);
                        setIsResetConfirmOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-200 hover:bg-neutral-800 hover:text-white flex items-center justify-between"
                    >
                      <span>${(amt / 1000).toFixed(0)}k Starting Cash</span>
                      <ArrowUpRight className="w-3 h-3 text-neutral-500" />
                    </button>
                  ))}
                  <div className="border-t border-neutral-800 mt-1 pt-1">
                    <button
                      onClick={() => setIsResetConfirmOpen(false)}
                      className="w-full text-center text-[11px] text-neutral-400 hover:text-neutral-200 py-1"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                handleSelectSymbol(selectedStock?.symbol || 'NVDA');
                setActiveTab('order');
              }}
              className="px-4 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/20 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Order</span>
            </button>
          </div>
        </div>

        {/* Real-time Portfolio Key Performance Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
          {/* Net Liquidation Value */}
          <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 shadow-sm relative overflow-hidden">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
              Total Net Equity
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-white mt-1">
              ${(positionsValuation?.totalPortfolioEquity ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px]">
              <span className={`font-mono font-bold ${(positionsValuation?.totalReturnDollars ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {(positionsValuation?.totalReturnDollars ?? 0) >= 0 ? '+' : ''}${(positionsValuation?.totalReturnDollars ?? 0).toFixed(2)} ({(positionsValuation?.totalReturnPercent ?? 0) >= 0 ? '+' : ''}{(positionsValuation?.totalReturnPercent ?? 0).toFixed(2)}%)
              </span>
              <span className="text-neutral-400">Total Return</span>
            </div>
          </div>

          {/* Cash / Buying Power */}
          <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 shadow-sm">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
              Available Cash
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-cyan-300 mt-1">
              ${(paperPortfolio?.cashBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-neutral-400 mt-1">
              {positionsValuation?.totalPortfolioEquity
                ? (((paperPortfolio?.cashBalance ?? 0) / positionsValuation.totalPortfolioEquity) * 100).toFixed(1)
                : '100.0'}% Liquid Reserve
            </div>
          </div>

          {/* Unrealized P&L */}
          <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 shadow-sm">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
              Unrealized P&L
            </span>
            <div className={`text-xl sm:text-2xl font-black font-mono mt-1 ${(positionsValuation?.totalUnrealizedPnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {(positionsValuation?.totalUnrealizedPnl ?? 0) >= 0 ? '+' : ''}${(positionsValuation?.totalUnrealizedPnl ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-400 mt-1">
              <span className={`font-mono font-bold ${(positionsValuation?.totalUnrealizedPnlPct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {(positionsValuation?.totalUnrealizedPnlPct ?? 0) >= 0 ? '+' : ''}{(positionsValuation?.totalUnrealizedPnlPct ?? 0).toFixed(2)}%
              </span>
              <span>across {(paperPortfolio?.positions || []).length} holdings</span>
            </div>
          </div>

          {/* Realized Gains */}
          <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 shadow-sm">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
              Realized P&L (Audit)
            </span>
            {(() => {
              const tradeHistory = paperPortfolio?.tradeHistory || [];
              const totalRealized = tradeHistory.reduce((acc, t) => acc + (t.realizedPnl || 0), 0);
              const isPos = totalRealized >= 0;
              return (
                <>
                  <div className={`text-xl sm:text-2xl font-black font-mono mt-1 ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isPos ? '+' : ''}${(totalRealized ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-1">
                    {tradeHistory.filter((t) => t.side === 'SELL').length} closed paper trades
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Capital Allocation Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Capital Allocation Skew</span>
            <span className="font-mono">
              Cash: {((paperPortfolio.cashBalance / positionsValuation.totalPortfolioEquity) * 100).toFixed(0)}% • Equities: {((positionsValuation.totalMarketValue / positionsValuation.totalPortfolioEquity) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden flex">
            <div
              className="bg-cyan-500 h-full transition-all duration-500"
              style={{ width: `${Math.min(100, (paperPortfolio.cashBalance / positionsValuation.totalPortfolioEquity) * 100)}%` }}
              title="Cash Allocation"
            />
            <div
              className="bg-blue-500 h-full transition-all duration-500"
              style={{ width: `${Math.min(100, (positionsValuation.totalMarketValue / positionsValuation.totalPortfolioEquity) * 100)}%` }}
              title="Equities Value"
            />
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="px-5 sm:px-6 pt-3 border-b border-neutral-800 bg-neutral-950/40 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('positions')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'positions'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Open Positions ({paperPortfolio.positions.length})</span>
          </button>

          <button
            id="portfolio-tab-treemap"
            onClick={() => setActiveTab('treemap')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'treemap'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <PieChart className="w-3.5 h-3.5 text-emerald-400" />
            <span>Holdings Treemap (D3)</span>
          </button>

          <button
            onClick={() => setActiveTab('order')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'order'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Order Ticket</span>
          </button>

          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pending'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Limits ({paperPortfolio.pendingOrders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Trade Ledger ({paperPortfolio.tradeHistory.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'border-blue-500 text-blue-400 bg-neutral-900'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Strategy Analytics</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="p-5 sm:p-6">
        {/* TAB 1: OPEN POSITIONS */}
        {activeTab === 'positions' && (
          <div className="space-y-4">
            {positionsValuation.detailedPositions.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl border border-dashed border-neutral-800 bg-neutral-950/40">
                <Briefcase className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">No Open Paper Positions</h3>
                <p className="text-xs text-neutral-400 max-w-md mx-auto mt-1">
                  You have no active holdings in your simulated portfolio. Test your strategy by placing a paper trade using real-time prices.
                </p>
                <button
                  onClick={() => {
                    handleSelectSymbol(selectedStock?.symbol || 'NVDA');
                    setActiveTab('order');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center gap-1.5 shadow-lg shadow-blue-600/20"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Paper Trade {selectedStock?.symbol || 'NVDA'}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-neutral-300">View Mode:</span>
                    <div className="flex items-center rounded-lg bg-neutral-950 border border-neutral-800 p-0.5">
                      <button
                        id="positions-view-table-btn"
                        onClick={() => setPositionsViewMode('table')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          positionsViewMode === 'table'
                            ? 'bg-neutral-800 text-white shadow-sm font-bold'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Table List</span>
                      </button>
                      <button
                        id="positions-view-treemap-btn"
                        onClick={() => setPositionsViewMode('treemap')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          positionsViewMode === 'treemap'
                            ? 'bg-blue-600 text-white shadow-sm font-bold'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        <PieChart className="w-3.5 h-3.5 text-emerald-400" />
                        <span>D3 Treemap Heatmap</span>
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-neutral-400 font-mono">
                    {paperPortfolio.positions.length} active position{paperPortfolio.positions.length === 1 ? '' : 's'}
                  </div>
                </div>

                {positionsViewMode === 'treemap' ? (
                  <PortfolioHoldingsTreemap
                    showSummaryBar={false}
                    height={520}
                    onSelectStock={(sym) => {
                      handleSelectSymbol(sym);
                    }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-800 text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                      <th className="pb-3 pl-2">Asset / Strategy</th>
                      <th className="pb-3 text-right">Shares</th>
                      <th className="pb-3 text-right">Avg Fill</th>
                      <th className="pb-3 text-right">Live Price</th>
                      <th className="pb-3 text-right">Market Value</th>
                      <th className="pb-3 text-right">Unrealized P&L</th>
                      <th className="pb-3 text-center">Brackets</th>
                      <th className="pb-3 pr-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60 font-mono">
                    {positionsValuation.detailedPositions.map((pos) => {
                      const isProfit = pos.unrealizedPnl >= 0;
                      return (
                        <tr key={pos.id} className="hover:bg-neutral-800/30 transition-colors group">
                          {/* Symbol & Strategy */}
                          <td className="py-3 pl-2 font-sans">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setSelectedSymbol(pos.symbol)}
                                title="Inspect in main interactive chart"
                                className="font-bold text-white hover:text-blue-400 flex items-center gap-1 transition-colors"
                              >
                                {pos.symbol}
                                <ExternalLink className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100" />
                              </button>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-sans border border-neutral-700">
                                {pos.strategyTag}
                              </span>
                            </div>
                            <div className="text-[11px] text-neutral-400 truncate max-w-[150px]">
                              {pos.stockName}
                            </div>
                          </td>

                          {/* Shares */}
                          <td className="py-3 text-right font-semibold text-neutral-200">
                            {pos.shares}
                            <span className="text-[10px] text-neutral-400 block font-normal font-sans">
                              {((pos.currentValue / positionsValuation.totalPortfolioEquity) * 100).toFixed(1)}% port
                            </span>
                          </td>

                          {/* Avg Fill */}
                          <td className="py-3 text-right text-neutral-300">
                            ${(pos.averageEntryPrice ?? 0).toFixed(2)}
                            <span className="text-[10px] text-neutral-400 block font-normal">
                              ${(pos.totalCost ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} cost
                            </span>
                          </td>

                          {/* Live Price */}
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <span
                                className={`font-bold transition-colors ${
                                  pos.tickDirection === 'up'
                                    ? 'text-emerald-400'
                                    : pos.tickDirection === 'down'
                                    ? 'text-rose-400'
                                    : 'text-white'
                                }`}
                              >
                                ${(pos.currentPrice ?? 0).toFixed(2)}
                              </span>
                              {pos.tickDirection === 'up' ? (
                                <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                              ) : pos.tickDirection === 'down' ? (
                                <ArrowDownRight className="w-3 h-3 text-rose-400" />
                              ) : null}
                            </div>
                            <span className="text-[10px] text-neutral-400 block font-normal">
                              Live tick
                            </span>
                          </td>

                          {/* Current Value */}
                          <td className="py-3 text-right font-bold text-white">
                            ${(pos.currentValue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>

                          {/* Unrealized P&L */}
                          <td className="py-3 text-right">
                            <div className={`font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isProfit ? '+' : ''}${(pos.unrealizedPnl ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <div className={`text-[10px] font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isProfit ? '+' : ''}{(pos.unrealizedPnlPercent ?? 0).toFixed(2)}%
                            </div>
                          </td>

                          {/* Brackets (SL / TP) */}
                          <td className="py-3 text-center font-sans">
                            {editingPosId === pos.id ? (
                              <div className="flex flex-col gap-1 p-2 bg-neutral-950 border border-neutral-750 rounded-lg min-w-[130px]">
                                <div className="text-[10px] text-neutral-400">SL: $<input type="number" step="0.5" value={editSl} onChange={(e) => setEditSl(e.target.value)} className="w-14 bg-neutral-800 text-white rounded px-1" /></div>
                                <div className="text-[10px] text-neutral-400">TP: $<input type="number" step="0.5" value={editTp} onChange={(e) => setEditTp(e.target.value)} className="w-14 bg-neutral-800 text-white rounded px-1" /></div>
                                <div className="flex gap-1 justify-center mt-1">
                                  <button onClick={() => { updatePositionBrackets(pos.id, editSl ? parseFloat(editSl) : undefined, editTp ? parseFloat(editTp) : undefined); setEditingPosId(null); }} className="px-1.5 py-0.5 rounded text-[9px] bg-blue-600 text-white">Save</button>
                                  <button onClick={() => setEditingPosId(null)} className="px-1.5 py-0.5 rounded text-[9px] bg-neutral-800 text-neutral-400">Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <span className={`text-[10px] block px-1.5 py-0.5 rounded ${pos.stopLossPrice ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' : 'text-neutral-400'}`}>
                                  SL: {pos.stopLossPrice ? `$${pos.stopLossPrice.toFixed(2)}` : 'None'}
                                </span>
                                <span className={`text-[10px] block px-1.5 py-0.5 rounded ${pos.takeProfitPrice ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'text-neutral-400'}`}>
                                  TP: {pos.takeProfitPrice ? `$${pos.takeProfitPrice.toFixed(2)}` : 'None'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Quick Actions */}
                          <td className="py-3 pr-2 text-right font-sans">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingPosId(pos.id);
                                  setEditSl(pos.stopLossPrice ? pos.stopLossPrice.toString() : '');
                                  setEditTp(pos.takeProfitPrice ? pos.takeProfitPrice.toString() : '');
                                }}
                                title="Adjust Stop Loss / Take Profit"
                                className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  handleSelectSymbol(pos.symbol);
                                  setOrderSide('BUY');
                                  setActiveTab('order');
                                }}
                                title="Buy more shares"
                                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-neutral-800 hover:bg-neutral-750 text-neutral-200 transition-colors"
                              >
                                + Buy
                              </button>

                              {pos.shares > 1 && (
                                <button
                                  onClick={() => closePaperPosition(pos.id, Math.floor(pos.shares / 2))}
                                  title="Sell 50% of this holding"
                                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-neutral-800 hover:bg-neutral-750 text-amber-300 transition-colors"
                                >
                                  Trim 50%
                                </button>
                              )}

                              <button
                                onClick={() => closePaperPosition(pos.id)}
                                title="Market sell all shares"
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 transition-colors"
                              >
                                Close 100%
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: HOLDINGS TREEMAP (D3) */}
        {activeTab === 'treemap' && (
          <div className="space-y-4">
            <PortfolioHoldingsTreemap
              showControls={true}
              showSummaryBar={true}
              height={560}
              onSelectStock={(sym) => {
                handleSelectSymbol(sym);
              }}
            />
          </div>
        )}

        {/* TAB 3: ORDER TICKET */}
        {activeTab === 'order' && (
          <div className="max-w-2xl mx-auto bg-neutral-950/60 p-5 sm:p-6 rounded-2xl border border-neutral-800 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                  Paper Order Placement Ticket
                </h3>
              </div>
              <span className="text-xs text-neutral-400 font-mono">
                Buying Power: <strong className="text-white">${(paperPortfolio?.cashBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
              </span>
            </div>

            {/* Quick Popular Ticker Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                Quick Select Stock:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_TICKERS.map((item) => (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() => handleSelectSymbol(item.symbol)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all border ${
                      orderSymbol.toUpperCase() === item.symbol
                        ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    {item.symbol} (${(livePrices[item.symbol]?.price || item.price).toFixed(2)})
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitOrder} className="space-y-4">
              {/* Symbol Input & Live Price Readout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Ticker Symbol
                  </label>
                  <input
                    type="text"
                    value={orderSymbol}
                    onChange={(e) => handleSelectSymbol(e.target.value.toUpperCase())}
                    placeholder="e.g. NVDA, AAPL, TSLA"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-750 rounded-xl text-white font-mono font-bold uppercase text-sm focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Current Live Market Price
                  </label>
                  <div className="px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl font-mono text-sm flex items-center justify-between">
                    <span className="font-bold text-white">${currentLivePrice.toFixed(2)}</span>
                    <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-sans">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Live Stream
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Side (BUY / SELL) & Order Type (MARKET / LIMIT) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Action
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderSide('BUY')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                        orderSide === 'BUY'
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      BUY (Long)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderSide('SELL')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                        orderSide === 'SELL'
                          ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/20'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      SELL (Exit)
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Execution Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderType('MARKET')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                        orderType === 'MARKET'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      MARKET
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderType('LIMIT');
                        if (!limitPrice) setLimitPrice(currentLivePrice.toFixed(2));
                      }}
                      className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                        orderType === 'LIMIT'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      LIMIT
                    </button>
                  </div>
                </div>
              </div>

              {/* Limit Price Input (Only for LIMIT orders) */}
              {orderType === 'LIMIT' && (
                <div className="p-3 bg-neutral-900/90 border border-neutral-800 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                      Target Limit Price ($)
                    </label>
                    <span className="text-[10px] text-neutral-400">
                      Current: ${currentLivePrice.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    value={limitPrice}
                    onChange={(e) => setLimitPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-750 rounded-lg text-white font-mono text-sm focus:outline-none focus:border-blue-500"
                    placeholder={currentLivePrice.toFixed(2)}
                    required
                  />
                  <p className="text-[11px] text-neutral-400">
                    Order executes automatically when real-time ticks reach this price.
                  </p>
                </div>
              )}

              {/* Position Sizing: Number of shares + Quick % Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Quantity (Shares)
                  </label>
                  <div className="flex items-center gap-1">
                    {[0.1, 0.25, 0.5, 0.95].map((fraction, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSizingShortcut(fraction)}
                        className="px-2 py-0.5 text-[10px] font-bold rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                      >
                        {fraction === 0.95 ? 'Max' : `${fraction * 100}%`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={orderShares}
                    onChange={(e) => setOrderShares(e.target.value)}
                    className="col-span-2 px-3 py-2 bg-neutral-900 border border-neutral-750 rounded-xl text-white font-mono font-bold text-sm focus:outline-none focus:border-blue-500"
                    required
                  />
                  <div className="px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-right font-mono text-xs text-neutral-400 flex items-center justify-end">
                    ~${(estimatedTotal ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Strategy Tag Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Strategy Playbook Tag
                </label>
                <select
                  value={strategyTag}
                  onChange={(e) => setStrategyTag(e.target.value as StrategyTag)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-neutral-750 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500"
                >
                  {STRATEGY_OPTIONS.map((opt) => (
                    <option key={opt.tag} value={opt.tag}>
                      {opt.icon} {opt.label} — {opt.desc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Risk Management Bracket Toggles */}
              <div className="space-y-2 p-3.5 bg-neutral-900/60 border border-neutral-800 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Risk Bracket Orders (SL / TP)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useBrackets}
                      onChange={(e) => {
                        setUseBrackets(e.target.checked);
                        if (e.target.checked && !stopLossPrice) {
                          setStopLossPrice((currentLivePrice * 0.95).toFixed(2));
                          setTakeProfitPrice((currentLivePrice * 1.10).toFixed(2));
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {useBrackets && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block">
                        Stop Loss ($)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={stopLossPrice}
                        onChange={(e) => setStopLossPrice(e.target.value)}
                        placeholder={(currentLivePrice * 0.95).toFixed(2)}
                        className="w-full px-2.5 py-1.5 bg-neutral-950 border border-rose-500/30 rounded-lg text-white font-mono text-xs focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                        Take Profit ($)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={takeProfitPrice}
                        onChange={(e) => setTakeProfitPrice(e.target.value)}
                        placeholder={(currentLivePrice * 1.10).toFixed(2)}
                        className="w-full px-2.5 py-1.5 bg-neutral-950 border border-emerald-500/30 rounded-lg text-white font-mono text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Trade Notes */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                  Strategy Rationale / Notes (Optional)
                </label>
                <input
                  type="text"
                  value={tradeNotes}
                  onChange={(e) => setTradeNotes(e.target.value)}
                  placeholder="e.g. Entering on XGBoost 30D forecast bullish divergence target"
                  className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-750 rounded-xl text-neutral-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className={`w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-all shadow-lg active:scale-98 ${
                  orderSide === 'BUY'
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
                }`}
              >
                Submit Paper {orderSide} Order: {sharesNum} {orderSymbol} (~${(estimatedTotal ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: PENDING LIMIT ORDERS */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            {paperPortfolio.pendingOrders.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl border border-dashed border-neutral-800 bg-neutral-950/40">
                <Clock className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">No Pending Limit Orders</h3>
                <p className="text-xs text-neutral-400 max-w-md mx-auto mt-1">
                  Limit orders are executed when actual live market price crosses your entry price. You currently have no pending orders.
                </p>
                <button
                  onClick={() => {
                    setOrderType('LIMIT');
                    setActiveTab('order');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-neutral-800 hover:bg-neutral-700 text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Place a Limit Order</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-neutral-800 text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-sans">
                      <th className="pb-3 pl-2">Asset / Side</th>
                      <th className="pb-3 text-right">Shares</th>
                      <th className="pb-3 text-right">Target Limit</th>
                      <th className="pb-3 text-right">Live Price</th>
                      <th className="pb-3 text-right">Trigger Distance</th>
                      <th className="pb-3">Strategy Tag</th>
                      <th className="pb-3 pr-2 text-right font-sans">Cancel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60">
                    {paperPortfolio.pendingOrders.map((order) => {
                      const curPrice = livePrices[order.symbol]?.price || 150.0;
                      const distancePct = ((curPrice - order.limitPrice) / order.limitPrice) * 100;
                      return (
                        <tr key={order.id} className="hover:bg-neutral-800/30 transition-colors">
                          <td className="py-3 pl-2 font-sans">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white">{order.symbol}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  order.side === 'BUY'
                                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                }`}
                              >
                                {order.side}
                              </span>
                            </div>
                            <span className="text-[10px] text-neutral-400">{order.stockName}</span>
                          </td>
                          <td className="py-3 text-right font-semibold text-neutral-200">
                            {order.shares}
                          </td>
                          <td className="py-3 text-right font-bold text-amber-400">
                            ${(order.limitPrice ?? 0).toFixed(2)}
                          </td>
                          <td className="py-3 text-right text-neutral-300">
                            ${(curPrice ?? 0).toFixed(2)}
                          </td>
                          <td className="py-3 text-right">
                            <span
                              className={`text-[11px] font-semibold ${
                                Math.abs(distancePct) < 1.0 ? 'text-amber-400 animate-pulse' : 'text-neutral-400'
                              }`}
                            >
                              {distancePct >= 0 ? '+' : ''}{(distancePct ?? 0).toFixed(2)}% away
                            </span>
                          </td>
                          <td className="py-3 font-sans">
                            <span className="text-[11px] text-neutral-300 px-2 py-0.5 bg-neutral-800 rounded border border-neutral-700">
                              {order.strategyTag}
                            </span>
                          </td>
                          <td className="py-3 pr-2 text-right font-sans">
                            <button
                              onClick={() => cancelPendingOrder(order.id)}
                              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-600/20 text-neutral-400 hover:text-rose-300 transition-colors"
                              title="Cancel limit order"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TRADE HISTORY & AUDIT LEDGER */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {paperPortfolio.tradeHistory.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl border border-dashed border-neutral-800 bg-neutral-950/40">
                <CheckCircle2 className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">No Trade History Yet</h3>
                <p className="text-xs text-neutral-400 max-w-md mx-auto mt-1">
                  Executed buys and sells will appear here with an institutional performance audit log.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-neutral-800 text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-sans">
                      <th className="pb-3 pl-2">Time</th>
                      <th className="pb-3">Asset</th>
                      <th className="pb-3 text-center">Type</th>
                      <th className="pb-3 text-right">Shares</th>
                      <th className="pb-3 text-right">Fill Price</th>
                      <th className="pb-3 text-right">Total Amount</th>
                      <th className="pb-3 text-right">Realized P&L</th>
                      <th className="pb-3">Strategy / Exit Trigger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60">
                    {paperPortfolio.tradeHistory.map((trade) => {
                      const isSell = trade.side === 'SELL';
                      const pnl = trade.realizedPnl;
                      const isWin = pnl !== undefined && pnl >= 0;
                      return (
                        <tr key={trade.id} className="hover:bg-neutral-800/30 transition-colors">
                          <td className="py-3 pl-2 text-[11px] text-neutral-400 font-sans">
                            {new Date(trade.timestamp).toLocaleDateString()}{' '}
                            <span className="text-neutral-400">
                              {new Date(trade.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </td>

                          <td className="py-3 font-sans">
                            <span className="font-bold text-white">{trade.symbol}</span>
                          </td>

                          <td className="py-3 text-center font-sans">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                trade.side === 'BUY'
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              }`}
                            >
                              {trade.side} ({trade.orderType})
                            </span>
                          </td>

                          <td className="py-3 text-right font-semibold text-neutral-200">
                            {trade.shares}
                          </td>

                          <td className="py-3 text-right text-neutral-300">
                            ${(trade.price ?? 0).toFixed(2)}
                          </td>

                          <td className="py-3 text-right font-bold text-white">
                            ${(trade.totalAmount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 text-right font-bold">
                            {isSell && pnl !== undefined ? (
                              <span className={isWin ? 'text-emerald-400' : 'text-rose-400'}>
                                {isWin ? '+' : ''}${(pnl ?? 0).toFixed(2)} ({trade.realizedPnlPercent !== undefined && trade.realizedPnlPercent >= 0 ? '+' : ''}{(trade.realizedPnlPercent ?? 0).toFixed(2)}%)
                              </span>
                            ) : (
                              <span className="text-neutral-400 font-normal font-sans">--</span>
                            )}
                          </td>

                          <td className="py-3 font-sans">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] px-1.5 py-0.5 bg-neutral-800 text-neutral-300 rounded border border-neutral-700">
                                {trade.strategyTag}
                              </span>
                              {trade.reason && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-neutral-950 text-neutral-400 rounded">
                                  {trade.reason}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: STRATEGY PERFORMANCE ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Top Stat Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                  Closed Trades
                </span>
                <span className="text-xl font-mono font-bold text-white mt-1 block">
                  {strategyAnalytics.totalTrades}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                  Win Rate %
                </span>
                <span className={`text-xl font-mono font-bold mt-1 block ${(strategyAnalytics?.winRate ?? 0) >= 50 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(strategyAnalytics?.winRate ?? 0).toFixed(1)}%
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                  Profit Factor
                </span>
                <span className="text-xl font-mono font-bold text-cyan-400 mt-1 block">
                  {(strategyAnalytics?.profitFactor ?? 0).toFixed(2)}x
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                  Best Single Trade
                </span>
                <span className="text-xl font-mono font-bold text-emerald-400 mt-1 block">
                  {strategyAnalytics?.bestTrade ? `+$${(strategyAnalytics.bestTrade.realizedPnl ?? 0).toFixed(2)}` : '$0.00'}
                </span>
              </div>
            </div>

            {/* Breakdown by Strategy Tag Table */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Strategy Playbook Comparison Matrix
                </h4>
              </div>
              <p className="text-xs text-neutral-400">
                Compare which algorithmic or discretionary playbook delivers superior returns against actual price fluctuations.
              </p>

              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-800 text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                      <th className="pb-3 pl-2">Strategy Model</th>
                      <th className="pb-3 text-right">Trades</th>
                      <th className="pb-3 text-right">Win Rate</th>
                      <th className="pb-3 text-right">Gross Profit</th>
                      <th className="pb-3 text-right">Gross Loss</th>
                      <th className="pb-3 text-right pr-2">Net Realized P&L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60 font-mono">
                    {strategyAnalytics.tagBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-neutral-500 font-sans text-xs">
                          Complete closed paper trades to generate strategy comparison metrics.
                        </td>
                      </tr>
                    ) : (
                      strategyAnalytics.tagBreakdown.map((row) => {
                        const isPos = row.netPnl >= 0;
                        return (
                          <tr key={row.tag} className="hover:bg-neutral-800/30 transition-colors">
                            <td className="py-3 pl-2 font-sans font-bold text-white flex items-center gap-2">
                              <span>
                                {STRATEGY_OPTIONS.find((s) => s.tag === row.tag)?.icon || '📌'}
                              </span>
                              <span>{row.tag}</span>
                            </td>
                            <td className="py-3 text-right text-neutral-300 font-semibold">
                              {row.totalTrades}
                            </td>
                            <td className={`py-3 text-right font-bold ${(row.winRate ?? 0) >= 50 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {(row.winRate ?? 0).toFixed(1)}%
                            </td>
                            <td className="py-3 text-right text-emerald-400 font-semibold">
                              +${(row.grossProfit ?? 0).toFixed(2)}
                            </td>
                            <td className="py-3 text-right text-rose-400 font-semibold">
                              -${(row.grossLoss ?? 0).toFixed(2)}
                            </td>
                            <td className={`py-3 text-right pr-2 font-bold ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isPos ? '+' : ''}${(row.netPnl ?? 0).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Holdings Allocation Treemap Section */}
            <div className="pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-emerald-400" />
                    <span>Active Capital Allocation & Performance Heatmap</span>
                  </h4>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Live hierarchical capital exposure sized by market value and color-coded by return
                  </p>
                </div>
                <button
                  id="analytics-open-treemap-tab-btn"
                  onClick={() => setActiveTab('treemap')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center gap-1.5 transition-colors border border-neutral-700/60"
                >
                  <span>Open Full Treemap Desk</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <PortfolioHoldingsTreemap
                showSummaryBar={false}
                showControls={false}
                height={400}
                onSelectStock={(sym) => handleSelectSymbol(sym)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
