import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AlertCondition, StockSummary } from '../../types/stock';
import {
  Bell,
  X,
  TrendingUp,
  TrendingDown,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  Zap,
  Volume2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

interface PriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSymbol?: string | null;
}

export const PriceAlertModal: React.FC<PriceAlertModalProps> = ({
  isOpen,
  onClose,
  targetSymbol,
}) => {
  const {
    selectedStock,
    livePrices,
    watchlist,
    alerts,
    addPriceAlert,
    removePriceAlert,
    rearmPriceAlert,
    browserNotificationPermission,
    requestNotificationPermission,
    sendTestNotification,
    triggerInstantAlertBreach,
  } = useApp();

  const symbolToUse = targetSymbol || selectedStock?.symbol || 'NVDA';
  const liveData = livePrices[symbolToUse];
  const currentPrice = liveData?.price || selectedStock?.price || 132.85;

  const [condition, setCondition] = useState<AlertCondition>('ABOVE');
  const [targetPrice, setTargetPrice] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [selectedStockName, setSelectedStockName] = useState<string>('');

  // Find stock name from watchlist, selectedStock, or default
  useEffect(() => {
    if (selectedStock && selectedStock.symbol === symbolToUse) {
      setSelectedStockName(selectedStock.name);
    } else {
      const match = watchlist.find((w) => w.symbol === symbolToUse);
      setSelectedStockName(match?.name || `${symbolToUse} Corporation`);
    }
  }, [symbolToUse, selectedStock, watchlist]);

  // Set initial default target price based on condition
  useEffect(() => {
    if (isOpen && currentPrice > 0) {
      if (condition === 'ABOVE') {
        setTargetPrice((currentPrice * 1.03).toFixed(2));
      } else {
        setTargetPrice((currentPrice * 0.97).toFixed(2));
      }
    }
  }, [isOpen, symbolToUse, condition, currentPrice]);

  if (!isOpen) return null;

  const parsedTarget = parseFloat(targetPrice);
  const isValidPrice = !isNaN(parsedTarget) && parsedTarget > 0;
  const priceDiff = isValidPrice ? parsedTarget - currentPrice : 0;
  const percentDiff = isValidPrice && currentPrice > 0 ? (priceDiff / currentPrice) * 100 : 0;

  // Active alerts for this specific symbol
  const symbolAlerts = alerts.filter((a) => a.symbol === symbolToUse);

  const handleApplyOffset = (offsetPercent: number) => {
    const calculated = currentPrice * (1 + offsetPercent / 100);
    setTargetPrice(calculated.toFixed(2));
    if (offsetPercent > 0) {
      setCondition('ABOVE');
    } else if (offsetPercent < 0) {
      setCondition('BELOW');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPrice) return;

    addPriceAlert({
      symbol: symbolToUse,
      stockName: selectedStockName,
      targetPrice: parsedTarget,
      condition,
      note: note.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-neutral-900 border border-neutral-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Set Price Alert Threshold
                <span className="text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono font-semibold">
                  {symbolToUse}
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Trigger real-time desktop notifications when the price breaches your target.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Current Live Price Card */}
          <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 flex items-center justify-between">
            <div>
              <span className="text-xs text-neutral-400 uppercase tracking-wider font-semibold">
                Live Market Price
              </span>
              <div className="text-xl font-mono font-bold text-white mt-0.5">
                ${currentPrice.toFixed(2)}
              </div>
              <div className="text-[11px] text-neutral-400 mt-0.5">{selectedStockName}</div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Zap className="w-3 h-3 text-blue-400 animate-pulse" />
                Real-Time Ticker
              </span>
              <div className="text-[11px] text-neutral-500 mt-1 font-mono">
                Last tick: {liveData?.lastTickTime || 'Live'}
              </div>
            </div>
          </div>

          {/* Browser Notification Status Banner */}
          <div className="p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs bg-neutral-950/50 border-neutral-800">
            <div className="flex items-center gap-2.5">
              {browserNotificationPermission === 'granted' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
              )}
              <div>
                <div className="font-semibold text-neutral-200">
                  {browserNotificationPermission === 'granted'
                    ? 'Browser Notifications: Active'
                    : 'Browser Notifications: Pending Setup'}
                </div>
                <div className="text-[11px] text-neutral-400">
                  {browserNotificationPermission === 'granted'
                    ? 'Native OS & browser popups will sound and alert when threshold is crossed.'
                    : 'Grant permission so alerts trigger even when this tab is in the background.'}
                </div>
              </div>
            </div>

            {browserNotificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors flex-shrink-0"
              >
                Enable
              </button>
            ) : (
              <button
                type="button"
                onClick={() => sendTestNotification(symbolToUse)}
                className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-semibold text-[11px] transition-colors flex items-center gap-1 flex-shrink-0"
                title="Send a sample browser notification right now"
              >
                <Volume2 className="w-3 h-3" />
                <span>Test Ping</span>
              </button>
            )}
          </div>

          {/* Alert Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Condition Type */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Trigger Condition
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCondition('ABOVE')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    condition === 'ABOVE'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-sm shadow-emerald-500/10'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:bg-neutral-850'
                  }`}
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Price Rises Above (≥ Target)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCondition('BELOW')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    condition === 'BELOW'
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 shadow-sm shadow-rose-500/10'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:bg-neutral-850'
                  }`}
                >
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                  <span>Price Falls Below (≤ Target)</span>
                </button>
              </div>
            </div>

            {/* Target Price Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  Target Price Threshold
                </label>
                {isValidPrice && (
                  <span
                    className={`text-xs font-mono font-semibold ${
                      priceDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {priceDiff >= 0 ? '+' : ''}${priceDiff.toFixed(2)} ({priceDiff >= 0 ? '+' : ''}
                    {percentDiff.toFixed(2)}%)
                  </span>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-sm">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full pl-8 pr-4 py-2.5 bg-neutral-950 border border-neutral-750 focus:border-blue-500 focus:outline-none rounded-xl text-white font-mono text-base font-bold"
                />
              </div>

              {/* Quick Offset Buttons */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className="text-[10px] text-neutral-400 uppercase font-semibold mr-1">
                  Quick Offsets:
                </span>
                {condition === 'ABOVE' ? (
                  <>
                    {[1, 2, 5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleApplyOffset(pct)}
                        className="px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-neutral-300 text-[11px] font-mono transition-colors border border-neutral-700/60"
                      >
                        +{pct}%
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {[-1, -2, -5, -10, -15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleApplyOffset(pct)}
                        className="px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-rose-500/20 hover:text-rose-300 text-neutral-300 text-[11px] font-mono transition-colors border border-neutral-700/60"
                      >
                        {pct}%
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Note / Thesis */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Alert Note or Strategy (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Key resistance breakout / Take profit"
                className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-750 focus:border-blue-500 focus:outline-none rounded-xl text-neutral-200 text-xs"
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => triggerInstantAlertBreach()}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-300 hover:text-white text-xs font-semibold border border-neutral-700 transition-colors flex items-center gap-1.5"
                title="Immediately test a breach notification"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Instant Test Breach</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-300 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isValidPrice}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Arm Price Alert</span>
                </button>
              </div>
            </div>
          </form>

          {/* Existing Alerts for This Stock */}
          {symbolAlerts.length > 0 && (
            <div className="pt-4 border-t border-neutral-800/80 space-y-2.5">
              <div className="text-xs font-bold text-neutral-300 flex items-center justify-between">
                <span>Existing Alerts for {symbolToUse}</span>
                <span className="text-[11px] text-neutral-500 font-mono font-normal">
                  {symbolAlerts.length} configured
                </span>
              </div>

              <div className="space-y-1.5">
                {symbolAlerts.map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800/80 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono ${
                          a.condition === 'ABOVE'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {a.condition === 'ABOVE' ? '▲ ≥' : '▼ ≤'} ${a.targetPrice.toFixed(2)}
                      </span>
                      {a.note && (
                        <span className="text-[11px] text-neutral-400 truncate max-w-[170px]">
                          {a.note}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          a.status === 'ACTIVE'
                            ? 'bg-blue-500/20 text-blue-400'
                            : a.status === 'TRIGGERED'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {a.status}
                      </span>

                      {a.status === 'TRIGGERED' && (
                        <button
                          type="button"
                          onClick={() => rearmPriceAlert(a.id)}
                          className="px-2 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 text-[10px] font-semibold transition-colors"
                        >
                          Re-Arm
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removePriceAlert(a.id)}
                        className="p-1 rounded text-neutral-500 hover:text-rose-400 transition-colors"
                        title="Delete Alert"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
