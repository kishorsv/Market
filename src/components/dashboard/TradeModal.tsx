import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { OrderSide, OrderType, StrategyTag } from '../../types/stock';
import { X, Zap, Shield, Sparkles } from 'lucide-react';

export const TradeModal: React.FC = () => {
  const {
    isTradeModalOpen,
    closeTradeModal,
    tradeModalSymbol,
    tradeModalSide,
    livePrices,
    selectedStock,
    paperPortfolio,
    executePaperTrade,
  } = useApp();

  const [symbol, setSymbol] = useState<string>('NVDA');
  const [side, setSide] = useState<OrderSide>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [shares, setShares] = useState<string>('20');
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [useBrackets, setUseBrackets] = useState<boolean>(false);
  const [stopLoss, setStopLoss] = useState<string>('');
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [strategyTag, setStrategyTag] = useState<StrategyTag>('AI Model Signal');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (isTradeModalOpen) {
      const sym = tradeModalSymbol || selectedStock?.symbol || 'NVDA';
      setSymbol(sym);
      setSide(tradeModalSide || 'BUY');
      const rawCur = livePrices[sym]?.price || (selectedStock?.symbol === sym ? selectedStock?.price : undefined) || 150.0;
      const cur = typeof rawCur === 'number' && !isNaN(rawCur) && rawCur > 0 ? rawCur : 150.0;
      setLimitPrice(cur.toFixed(2));
      setStopLoss((cur * 0.95).toFixed(2));
      setTakeProfit((cur * 1.10).toFixed(2));
    }
  }, [isTradeModalOpen, tradeModalSymbol, tradeModalSide, livePrices, selectedStock]);

  if (!isTradeModalOpen) return null;

  const rawCurPrice = livePrices[symbol]?.price || (selectedStock?.symbol === symbol ? selectedStock?.price : undefined) || 150.0;
  const curPrice = typeof rawCurPrice === 'number' && !isNaN(rawCurPrice) && rawCurPrice > 0 ? rawCurPrice : 150.0;
  const numShares = Math.max(1, parseInt(shares, 10) || 0);
  const effectivePrice = orderType === 'LIMIT' && parseFloat(limitPrice) > 0 ? parseFloat(limitPrice) : curPrice;
  const totalCost = numShares * effectivePrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stockName = (selectedStock?.symbol === symbol ? selectedStock.name : null) || `${symbol} Equity`;

    const res = executePaperTrade({
      symbol,
      stockName,
      side,
      orderType,
      shares: numShares,
      limitPrice: orderType === 'LIMIT' ? parseFloat(limitPrice) : undefined,
      stopLossPrice: useBrackets && stopLoss ? parseFloat(stopLoss) : undefined,
      takeProfitPrice: useBrackets && takeProfit ? parseFloat(takeProfit) : undefined,
      strategyTag,
      notes: notes.trim() || undefined,
    });

    if (res.success) {
      closeTradeModal();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-neutral-900 border border-neutral-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Paper Trade Ticket: {symbol}
              </h3>
              <p className="text-[11px] text-neutral-400 font-mono">
                Live Price: <strong className="text-white">${(curPrice ?? 0).toFixed(2)}</strong> • Cash: ${(paperPortfolio?.cashBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <button
            onClick={closeTradeModal}
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* Side & Type */}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-950 border border-neutral-800 rounded-xl">
              <button
                type="button"
                onClick={() => setSide('BUY')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  side === 'BUY' ? 'bg-emerald-600 text-white shadow' : 'text-neutral-400 hover:text-white'
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setSide('SELL')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  side === 'SELL' ? 'bg-rose-600 text-white shadow' : 'text-neutral-400 hover:text-white'
                }`}
              >
                SELL
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-950 border border-neutral-800 rounded-xl">
              <button
                type="button"
                onClick={() => setOrderType('MARKET')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  orderType === 'MARKET' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                MARKET
              </button>
              <button
                type="button"
                onClick={() => setOrderType('LIMIT')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  orderType === 'LIMIT' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                LIMIT
              </button>
            </div>
          </div>

          {/* Limit Price */}
          {orderType === 'LIMIT' && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                Target Limit Price ($)
              </label>
              <input
                type="number"
                step="0.05"
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-750 rounded-xl text-white font-mono text-xs focus:outline-none"
                required
              />
            </div>
          )}

          {/* Shares */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
              <span>Shares</span>
              <span className="text-neutral-400 font-mono font-normal">
                Est. Total: ~${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="number"
              min="1"
              step="1"
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-750 rounded-xl text-white font-mono text-sm focus:outline-none"
              required
            />
          </div>

          {/* Strategy Tag */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-400" />
              Strategy Tag
            </label>
            <select
              value={strategyTag}
              onChange={(e) => setStrategyTag(e.target.value as StrategyTag)}
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-750 rounded-xl text-white text-xs focus:outline-none"
            >
              <option value="AI Model Signal">🤖 AI Model Signal (ML Prediction)</option>
              <option value="Momentum Breakout">🚀 Momentum Breakout</option>
              <option value="Mean Reversion">🔄 Mean Reversion</option>
              <option value="Trend Following">📈 Trend Following</option>
              <option value="Earnings / Fundamental">📊 Earnings / Fundamental</option>
              <option value="Discretionary">🧠 Discretionary</option>
            </select>
          </div>

          {/* Brackets */}
          <div className="space-y-2 p-3 bg-neutral-950 border border-neutral-800 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                Stop Loss & Take Profit
              </span>
              <input
                type="checkbox"
                checked={useBrackets}
                onChange={(e) => setUseBrackets(e.target.checked)}
                className="w-4 h-4 rounded bg-neutral-800 text-blue-600 focus:ring-0"
              />
            </div>
            {useBrackets && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  type="number"
                  step="0.1"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  placeholder="Stop Loss ($)"
                  className="px-2 py-1.5 bg-neutral-900 border border-rose-500/30 rounded-lg text-white font-mono text-xs focus:outline-none"
                />
                <input
                  type="number"
                  step="0.1"
                  value={takeProfit}
                  onChange={(e) => setTakeProfit(e.target.value)}
                  placeholder="Take Profit ($)"
                  className="px-2 py-1.5 bg-neutral-900 border border-emerald-500/30 rounded-lg text-white font-mono text-xs focus:outline-none"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className={`w-full py-2.5 rounded-xl font-bold text-xs tracking-wide transition-all shadow-md ${
              side === 'BUY'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
            }`}
          >
            Confirm Paper {side} Order
          </button>
        </form>
      </div>
    </div>
  );
};
