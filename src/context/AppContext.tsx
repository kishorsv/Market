import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  StockSummary,
  PricePoint,
  StockPredictionResult,
  ModelType,
  PredictionHorizon,
  TimeFrame,
  ChartType,
  WatchlistItem,
  PriceAlert,
  AlertCondition,
  AlertTriggerEvent,
  PaperPortfolio,
  PaperPosition,
  PaperTradeRecord,
  PendingLimitOrder,
  OrderSide,
  OrderType,
  StrategyTag,
} from '../types/stock';
import { api } from '../services/api';
import {
  getNotificationPermission,
  requestNotificationPermission as requestBrowserPerm,
  triggerBrowserNotification,
  playAlertChime,
} from '../utils/alerts';

export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'predictor'
  | 'market'
  | 'options'
  | 'futures'
  | 'screener'
  | 'technicals'
  | 'models'
  | 'backtest'
  | 'compare'
  | 'watchlist'
  | 'portfolio'
  | 'alerts'
  | 'news'
  | 'analyst'
  | 'reports'
  | 'about'
  | 'marketplace';

export interface IndicatorSettings {
  sma20: boolean;
  sma50: boolean;
  sma200: boolean;
  ema12: boolean;
  ema26: boolean;
  bollinger: boolean;
  rsi: boolean;
  macd: boolean;
  volume: boolean;
  atr: boolean;
}

export interface SavedChartSettings {
  indicators: IndicatorSettings;
  chartType: ChartType;
  timeframe: TimeFrame;
  selectedModel: ModelType;
  selectedHorizon: PredictionHorizon;
  showVolMA?: boolean;
  savedAt: string;
}

interface ToastNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
}

export interface LivePriceData {
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  lastTickTime: string;
  tickDirection: 'up' | 'down' | 'neutral';
}

export type ThemeMode = 'obsidian-gold' | 'porcelain-ivory' | 'midnight-emerald' | 'copper-slate';

interface AppContextType {
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  selectedStock: StockSummary | null;
  stockHistory: PricePoint[];
  currentPrediction: StockPredictionResult | null;
  timeframe: TimeFrame;
  setTimeframe: (tf: TimeFrame) => void;
  chartType: ChartType;
  setChartType: (ct: ChartType) => void;
  selectedModel: ModelType;
  setSelectedModel: (m: ModelType) => void;
  selectedHorizon: PredictionHorizon;
  setSelectedHorizon: (h: PredictionHorizon) => void;
  indicators: IndicatorSettings;
  toggleIndicator: (key: keyof IndicatorSettings) => void;
  saveChartSettings: (custom?: Partial<SavedChartSettings>) => boolean;
  resetChartSettings: () => void;
  lastSavedSettingsTime: string | null;
  hasSavedSettings: boolean;
  watchlist: WatchlistItem[];
  addToWatchlist: (symbol: string, name: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  isInWatchlist: (symbol: string) => boolean;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  isDayTrader: boolean;
  toggleDayTraderMode: () => void;
  isLoadingStock: boolean;
  isLoadingPrediction: boolean;
  refreshStockData: (symbol?: string) => Promise<void>;
  notifications: ToastNotification[];
  addNotification: (type: ToastNotification['type'], title: string, message: string) => void;
  removeNotification: (id: string) => void;

  // Real-Time Price Alerting & Ticker
  alerts: PriceAlert[];
  alertHistory: AlertTriggerEvent[];
  livePrices: Record<string, LivePriceData>;
  isLiveTickerActive: boolean;
  setIsLiveTickerActive: (active: boolean) => void;
  tickerIntervalMs: number;
  setTickerIntervalMs: (ms: number) => void;
  browserNotificationPermission: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendTestNotification: (symbol?: string) => void;
  addPriceAlert: (alert: {
    symbol: string;
    stockName: string;
    targetPrice: number;
    condition: AlertCondition;
    note?: string;
  }) => PriceAlert;
  addBatchPriceAlerts: (
    alertList: Array<{
      symbol: string;
      stockName: string;
      targetPrice: number;
      condition: AlertCondition;
      note?: string;
    }>,
    options?: { replaceExisting?: boolean; strategyLabel?: string }
  ) => PriceAlert[];
  clearAlertsForSymbols: (symbols: string[]) => void;
  updatePriceAlert: (id: string, updates: Partial<PriceAlert>) => void;
  removePriceAlert: (id: string) => void;
  rearmPriceAlert: (id: string) => void;
  toggleMuteAlert: (id: string) => void;
  clearTriggeredAlerts: () => void;
  simulatePriceChange: (symbol: string, newPrice: number) => void;
  simulateMarketTick: () => void;
  triggerInstantAlertBreach: (alertId?: string) => void;
  isAlertModalOpen: boolean;
  setIsAlertModalOpen: (open: boolean) => void;
  alertModalTargetSymbol: string | null;
  openAlertModal: (symbol?: string) => void;
  closeAlertModal: () => void;

  // Portfolio Simulation & Paper Trading
  paperPortfolio: PaperPortfolio;
  executePaperTrade: (order: {
    symbol: string;
    stockName: string;
    side: OrderSide;
    orderType: OrderType;
    shares: number;
    limitPrice?: number;
    stopLossPrice?: number;
    takeProfitPrice?: number;
    strategyTag?: StrategyTag;
    notes?: string;
  }) => { success: boolean; message: string };
  closePaperPosition: (positionId: string, sharesToClose?: number) => { success: boolean; message: string };
  updatePositionBrackets: (positionId: string, stopLossPrice?: number, takeProfitPrice?: number) => void;
  cancelPendingOrder: (orderId: string) => void;
  resetPaperPortfolio: (initialCapital?: number) => void;
  seedSamplePortfolio: () => void;
  isTradeModalOpen: boolean;
  setIsTradeModalOpen: (open: boolean) => void;
  tradeModalSymbol: string | null;
  tradeModalSide: OrderSide;
  openTradeModal: (symbol?: string, side?: OrderSide) => void;
  closeTradeModal: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_INDICATORS: IndicatorSettings = {
  sma20: true,
  sma50: true,
  sma200: false,
  ema12: false,
  ema26: false,
  bollinger: true,
  rsi: true,
  macd: false,
  volume: true,
  atr: false,
};

const DEFAULT_INITIAL_CASH = 100000;

const DEFAULT_PAPER_PORTFOLIO: PaperPortfolio = {
  cashBalance: 76545.00,
  initialCapital: 100000.00,
  positions: [
    {
      id: 'pos-init-1',
      symbol: 'NVDA',
      stockName: 'NVIDIA Corporation',
      shares: 100,
      averageEntryPrice: 124.50,
      totalCost: 12450.00,
      openedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      stopLossPrice: 118.00,
      takeProfitPrice: 155.00,
      strategyTag: 'AI Model Signal',
      notes: 'Entered following XGBoost 30D bullish forecast',
    },
    {
      id: 'pos-init-2',
      symbol: 'AAPL',
      stockName: 'Apple Inc.',
      shares: 50,
      averageEntryPrice: 220.10,
      totalCost: 11005.00,
      openedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      stopLossPrice: 212.00,
      takeProfitPrice: 245.00,
      strategyTag: 'Trend Following',
      notes: 'Breakout above 50-day moving average',
    },
  ],
  tradeHistory: [
    {
      id: 'trade-init-1',
      symbol: 'MSFT',
      stockName: 'Microsoft Corp.',
      side: 'SELL',
      orderType: 'MARKET',
      shares: 40,
      price: 448.20,
      totalAmount: 17928.00,
      timestamp: new Date(Date.now() - 1 * 86400000).toISOString(),
      realizedPnl: 960.00,
      realizedPnlPercent: 5.66,
      strategyTag: 'Momentum Breakout',
      reason: 'TAKE_PROFIT',
      notes: 'Filled take-profit order at resistance target',
    },
  ],
  pendingOrders: [
    {
      id: 'order-init-1',
      symbol: 'TSLA',
      stockName: 'Tesla, Inc.',
      side: 'BUY',
      shares: 30,
      limitPrice: 205.00,
      createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
      strategyTag: 'Mean Reversion',
      stopLossPrice: 195.00,
      takeProfitPrice: 235.00,
      status: 'PENDING',
    },
  ],
  createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  lastUpdated: new Date().toISOString(),
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<AppPage>('landing');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NVDA');
  const [selectedStock, setSelectedStock] = useState<StockSummary | null>(null);
  const [stockHistory, setStockHistory] = useState<PricePoint[]>([]);
  const [currentPrediction, setCurrentPrediction] = useState<StockPredictionResult | null>(null);

  // Load saved technical indicators and chart view state from localStorage if available
  const [initialSavedSettings] = useState<SavedChartSettings | null>(() => {
    try {
      const raw = localStorage.getItem('nexora_chart_settings');
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Could not parse saved chart settings from localStorage', e);
    }
    return null;
  });

  const [timeframe, setTimeframe] = useState<TimeFrame>(() => initialSavedSettings?.timeframe || '6M');
  const [chartType, setChartType] = useState<ChartType>(() => initialSavedSettings?.chartType || 'candlestick');
  const [selectedModel, setSelectedModel] = useState<ModelType>(() => initialSavedSettings?.selectedModel || 'xgboost');
  const [selectedHorizon, setSelectedHorizon] = useState<PredictionHorizon>(() => initialSavedSettings?.selectedHorizon || '30D');
  const [indicators, setIndicators] = useState<IndicatorSettings>(() => ({
    ...DEFAULT_INDICATORS,
    ...(initialSavedSettings?.indicators || {}),
  }));
  const [lastSavedSettingsTime, setLastSavedSettingsTime] = useState<string | null>(() => initialSavedSettings?.savedAt || null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('nexora_theme');
      if (saved === 'porcelain-ivory' || saved === 'day-trader' || saved === 'light') return 'porcelain-ivory';
      if (saved === 'midnight-emerald') return 'midnight-emerald';
      if (saved === 'copper-slate') return 'copper-slate';
      if (saved === 'obsidian-gold' || saved === 'deep-space' || saved === 'dark') return 'obsidian-gold';
    } catch (e) {
      // ignore
    }
    return 'obsidian-gold';
  });
  const [isLoadingStock, setIsLoadingStock] = useState<boolean>(false);
  const [isLoadingPrediction, setIsLoadingPrediction] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  // Watchlist initialized from localStorage
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_watchlist');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return [
      { symbol: 'NVDA', name: 'NVIDIA Corporation', addedAt: new Date().toISOString() },
      { symbol: 'AAPL', name: 'Apple Inc.', addedAt: new Date().toISOString() },
      { symbol: 'MSFT', name: 'Microsoft Corporation', addedAt: new Date().toISOString() },
      { symbol: 'AMZN', name: 'Amazon.com, Inc.', addedAt: new Date().toISOString() },
    ];
  });

  // Price Alerts initialized from localStorage with realistic starter thresholds
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_price_alerts');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'alert-nvda-1',
        symbol: 'NVDA',
        stockName: 'NVIDIA Corporation',
        targetPrice: 135.0,
        condition: 'ABOVE',
        createdAt: new Date().toISOString(),
        status: 'ACTIVE',
        note: 'Breakout above key psychological resistance',
      },
      {
        id: 'alert-nvda-2',
        symbol: 'NVDA',
        stockName: 'NVIDIA Corporation',
        targetPrice: 130.0,
        condition: 'BELOW',
        createdAt: new Date().toISOString(),
        status: 'ACTIVE',
        note: 'Support pullback watch',
      },
      {
        id: 'alert-aapl-1',
        symbol: 'AAPL',
        stockName: 'Apple Inc.',
        targetPrice: 231.5,
        condition: 'ABOVE',
        createdAt: new Date().toISOString(),
        status: 'ACTIVE',
        note: 'Q3 Product cycle rally trigger',
      },
    ];
  });

  // Alert Trigger History initialized from localStorage
  const [alertHistory, setAlertHistory] = useState<AlertTriggerEvent[]>(() => {
    try {
      const saved = localStorage.getItem('nexora_alert_history');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  // Real-time live prices cache
  const [livePrices, setLivePrices] = useState<Record<string, LivePriceData>>({
    NVDA: { price: 132.85, change: 4.45, changePercent: 3.47, previousClose: 128.4, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
    AAPL: { price: 228.4, change: 2.25, changePercent: 0.99, previousClose: 226.15, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
    MSFT: { price: 448.2, change: 5.6, changePercent: 1.26, previousClose: 442.6, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
    AMZN: { price: 186.5, change: -1.2, changePercent: -0.64, previousClose: 187.7, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
    GOOGL: { price: 168.3, change: 1.1, changePercent: 0.66, previousClose: 167.2, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
    TSLA: { price: 214.5, change: -3.8, changePercent: -1.74, previousClose: 218.3, lastTickTime: new Date().toLocaleTimeString(), tickDirection: 'neutral' },
  });

  const [isLiveTickerActive, setIsLiveTickerActive] = useState<boolean>(true);
  const [tickerIntervalMs, setTickerIntervalMs] = useState<number>(3500);
  const [browserNotificationPermission, setBrowserNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());

  // Modal state
  const [isAlertModalOpen, setIsAlertModalOpen] = useState<boolean>(false);
  const [alertModalTargetSymbol, setAlertModalTargetSymbol] = useState<string | null>(null);

  // Sync alerts & history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('nexora_price_alerts', JSON.stringify(alerts));
    } catch (e) {}
  }, [alerts]);

  useEffect(() => {
    try {
      localStorage.setItem('nexora_alert_history', JSON.stringify(alertHistory));
    } catch (e) {}
  }, [alertHistory]);

  // Paper Trading Portfolio initialized from localStorage with schema fallback
  const [paperPortfolio, setPaperPortfolio] = useState<PaperPortfolio>(() => {
    try {
      const saved = localStorage.getItem('nexora_paper_portfolio');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_PAPER_PORTFOLIO,
            ...parsed,
            cashBalance:
              typeof parsed.cashBalance === 'number' && !isNaN(parsed.cashBalance)
                ? parsed.cashBalance
                : DEFAULT_PAPER_PORTFOLIO.cashBalance,
            initialCapital:
              typeof parsed.initialCapital === 'number' && !isNaN(parsed.initialCapital)
                ? parsed.initialCapital
                : DEFAULT_PAPER_PORTFOLIO.initialCapital,
            positions: Array.isArray(parsed.positions) ? parsed.positions : DEFAULT_PAPER_PORTFOLIO.positions,
            tradeHistory: Array.isArray(parsed.tradeHistory) ? parsed.tradeHistory : DEFAULT_PAPER_PORTFOLIO.tradeHistory,
            pendingOrders: Array.isArray(parsed.pendingOrders) ? parsed.pendingOrders : DEFAULT_PAPER_PORTFOLIO.pendingOrders,
          };
        }
      }
    } catch (e) {}
    return DEFAULT_PAPER_PORTFOLIO;
  });

  const paperPortfolioRef = useRef(paperPortfolio);
  paperPortfolioRef.current = paperPortfolio;

  // Sync paperPortfolio to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('nexora_paper_portfolio', JSON.stringify(paperPortfolio));
    } catch (e) {}
  }, [paperPortfolio]);

  // Trade Modal State
  const [isTradeModalOpen, setIsTradeModalOpen] = useState<boolean>(false);
  const [tradeModalSymbol, setTradeModalSymbol] = useState<string | null>(null);
  const [tradeModalSide, setTradeModalSide] = useState<OrderSide>('BUY');

  const alertsRef = useRef(alerts);
  alertsRef.current = alerts;
  const watchlistRef = useRef(watchlist);
  watchlistRef.current = watchlist;
  const livePricesRef = useRef(livePrices);
  livePricesRef.current = livePrices;
  const selectedStockRef = useRef(selectedStock);
  selectedStockRef.current = selectedStock;

  const addNotification = (type: ToastNotification['type'], title: string, message: string) => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    setNotifications((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeNotification(id);
    }, 5000);
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const requestNotificationPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
    const perm = await requestBrowserPerm();
    setBrowserNotificationPermission(perm);
    if (perm === 'granted') {
      addNotification(
        'success',
        'Desktop Notifications Enabled',
        'You will receive instant system alerts when prices cross your target thresholds.'
      );
      triggerBrowserNotification('NEXORA AI Alert System', {
        body: 'Real-time price monitoring active for your watchlist.',
      });
    } else if (perm === 'denied') {
      addNotification(
        'warning',
        'Notifications Blocked',
        'Browser notifications were blocked. In-app audio pings and badges will still trigger.'
      );
    }
    return perm;
  };

  const sendTestNotification = (symbol: string = 'NVDA') => {
    const currentPrice = livePrices[symbol]?.price || 132.85;
    const title = `🔔 Test Alert: ${symbol} Threshold Breached!`;
    const body = `${symbol} is trading at $${currentPrice.toFixed(2)}. Browser notification engine functioning normally.`;

    playAlertChime('bull');
    const sent = triggerBrowserNotification(title, { body });
    addNotification(
      'success',
      title,
      `${body} ${sent ? '• Browser notification dispatched.' : '• (Enable browser notifications for desktop popups)'}`
    );
  };

  // Evaluate alerts against a stock price update
  const checkAlertBreaches = useCallback(
    (symbol: string, stockName: string, newPrice: number) => {
      const activeAlerts = alertsRef.current.filter(
        (a) => a.symbol === symbol && a.status === 'ACTIVE'
      );
      if (activeAlerts.length === 0) return;

      const triggeredAlerts: { alert: PriceAlert; breachPrice: number }[] = [];

      for (const alert of activeAlerts) {
        let isBreached = false;
        if (alert.condition === 'ABOVE' && newPrice >= alert.targetPrice) {
          isBreached = true;
        } else if (alert.condition === 'BELOW' && newPrice <= alert.targetPrice) {
          isBreached = true;
        }

        if (isBreached) {
          triggeredAlerts.push({ alert, breachPrice: newPrice });
        }
      }

      if (triggeredAlerts.length > 0) {
        setAlerts((prev) =>
          prev.map((a) => {
            const hit = triggeredAlerts.find((t) => t.alert.id === a.id);
            if (hit) {
              return {
                ...a,
                status: 'TRIGGERED',
                breachPrice: hit.breachPrice,
                triggeredAt: new Date().toISOString(),
                browserNotificationSent: true,
              };
            }
            return a;
          })
        );

        triggeredAlerts.forEach(({ alert, breachPrice }) => {
          const isAbove = alert.condition === 'ABOVE';
          playAlertChime(isAbove ? 'bull' : 'bear');

          const title = isAbove
            ? `🚨 Target Breached: ${symbol} >= $${alert.targetPrice.toFixed(2)}`
            : `⚠️ Support Breached: ${symbol} <= $${alert.targetPrice.toFixed(2)}`;

          const body = `${alert.stockName || stockName} reached $${breachPrice.toFixed(2)} (Threshold: $${alert.targetPrice.toFixed(2)}).`;

          const sent = triggerBrowserNotification(title, { body });

          addNotification(isAbove ? 'success' : 'warning', title, body);

          const event: AlertTriggerEvent = {
            id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            alertId: alert.id,
            symbol,
            stockName: alert.stockName || stockName,
            targetPrice: alert.targetPrice,
            breachPrice,
            condition: alert.condition,
            timestamp: new Date().toISOString(),
            browserNotificationSent: sent,
          };

          setAlertHistory((prev) => [event, ...prev].slice(0, 50));
        });
      }
    },
    []
  );

  // Evaluate pending paper limit orders and stop-loss / take-profit brackets against real-time market price
  const evaluatePaperOrdersAndBrackets = useCallback((symbol: string, currentPrice: number) => {
    const currentPortfolio = paperPortfolioRef.current;
    let portfolioChanged = false;
    let nextCash = currentPortfolio.cashBalance;
    let nextPositions = [...currentPortfolio.positions];
    let nextTradeHistory = [...currentPortfolio.tradeHistory];
    let nextPendingOrders = [...currentPortfolio.pendingOrders];

    // 1. Evaluate Pending Limit Orders for this symbol
    const matchingOrders = nextPendingOrders.filter(
      (o) => o.symbol === symbol && o.status === 'PENDING'
    );

    for (const order of matchingOrders) {
      if (order.side === 'BUY' && currentPrice <= order.limitPrice) {
        const totalCost = Number((order.shares * currentPrice).toFixed(2));
        if (nextCash >= totalCost) {
          nextCash = Number((nextCash - totalCost).toFixed(2));
          const existingIdx = nextPositions.findIndex((p) => p.symbol === symbol);
          if (existingIdx >= 0) {
            const prev = nextPositions[existingIdx];
            const newShares = prev.shares + order.shares;
            const newCost = Number((prev.totalCost + totalCost).toFixed(2));
            nextPositions[existingIdx] = {
              ...prev,
              shares: newShares,
              totalCost: newCost,
              averageEntryPrice: Number((newCost / newShares).toFixed(2)),
              stopLossPrice: order.stopLossPrice || prev.stopLossPrice,
              takeProfitPrice: order.takeProfitPrice || prev.takeProfitPrice,
            };
          } else {
            nextPositions.unshift({
              id: `pos-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
              symbol: order.symbol,
              stockName: order.stockName,
              shares: order.shares,
              averageEntryPrice: currentPrice,
              totalCost,
              openedAt: new Date().toISOString(),
              stopLossPrice: order.stopLossPrice,
              takeProfitPrice: order.takeProfitPrice,
              strategyTag: order.strategyTag,
              notes: `Limit Buy filled @ $${currentPrice.toFixed(2)}`,
            });
          }

          nextTradeHistory.unshift({
            id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            symbol: order.symbol,
            stockName: order.stockName,
            side: 'BUY',
            orderType: 'LIMIT',
            shares: order.shares,
            price: currentPrice,
            totalAmount: totalCost,
            timestamp: new Date().toISOString(),
            strategyTag: order.strategyTag,
            reason: 'LIMIT_TRIGGER',
            notes: `Limit Buy triggered at $${order.limitPrice.toFixed(2)}`,
          });

          nextPendingOrders = nextPendingOrders.filter((o) => o.id !== order.id);
          portfolioChanged = true;

          playAlertChime('bull');
          addNotification(
            'success',
            `🎯 Limit Buy Filled: ${order.symbol}`,
            `Bought ${order.shares} shares @ $${currentPrice.toFixed(2)} ($${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })})`
          );
        }
      } else if (order.side === 'SELL' && currentPrice >= order.limitPrice) {
        const posIdx = nextPositions.findIndex((p) => p.symbol === symbol);
        if (posIdx >= 0 && nextPositions[posIdx].shares >= order.shares) {
          const pos = nextPositions[posIdx];
          const proceeds = Number((order.shares * currentPrice).toFixed(2));
          const costBasis = Number((order.shares * pos.averageEntryPrice).toFixed(2));
          const realizedPnl = Number((proceeds - costBasis).toFixed(2));
          const realizedPnlPercent = Number((((currentPrice - pos.averageEntryPrice) / pos.averageEntryPrice) * 100).toFixed(2));

          nextCash = Number((nextCash + proceeds).toFixed(2));

          if (pos.shares === order.shares) {
            nextPositions.splice(posIdx, 1);
          } else {
            nextPositions[posIdx] = {
              ...pos,
              shares: pos.shares - order.shares,
              totalCost: Number((pos.totalCost - costBasis).toFixed(2)),
            };
          }

          nextTradeHistory.unshift({
            id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            symbol: order.symbol,
            stockName: order.stockName,
            side: 'SELL',
            orderType: 'LIMIT',
            shares: order.shares,
            price: currentPrice,
            totalAmount: proceeds,
            timestamp: new Date().toISOString(),
            realizedPnl,
            realizedPnlPercent,
            strategyTag: order.strategyTag,
            reason: 'LIMIT_TRIGGER',
            notes: `Limit Sell triggered at $${order.limitPrice.toFixed(2)}`,
          });

          nextPendingOrders = nextPendingOrders.filter((o) => o.id !== order.id);
          portfolioChanged = true;

          playAlertChime(realizedPnl >= 0 ? 'bull' : 'bear');
          addNotification(
            realizedPnl >= 0 ? 'success' : 'warning',
            `🎯 Limit Sell Filled: ${order.symbol}`,
            `Sold ${order.shares} shares @ $${currentPrice.toFixed(2)} (P&L: ${realizedPnl >= 0 ? '+' : ''}$${realizedPnl.toFixed(2)})`
          );
        }
      }
    }

    // 2. Evaluate Open Position Stop Loss & Take Profit brackets
    const posToClose: { pos: PaperPosition; reason: 'STOP_LOSS' | 'TAKE_PROFIT' }[] = [];
    for (const pos of nextPositions) {
      if (pos.symbol === symbol) {
        if (pos.stopLossPrice && currentPrice <= pos.stopLossPrice) {
          posToClose.push({ pos, reason: 'STOP_LOSS' });
        } else if (pos.takeProfitPrice && currentPrice >= pos.takeProfitPrice) {
          posToClose.push({ pos, reason: 'TAKE_PROFIT' });
        }
      }
    }

    for (const { pos, reason } of posToClose) {
      const proceeds = Number((pos.shares * currentPrice).toFixed(2));
      const costBasis = pos.totalCost;
      const realizedPnl = Number((proceeds - costBasis).toFixed(2));
      const realizedPnlPercent = Number((((currentPrice - pos.averageEntryPrice) / pos.averageEntryPrice) * 100).toFixed(2));

      nextCash = Number((nextCash + proceeds).toFixed(2));
      nextPositions = nextPositions.filter((p) => p.id !== pos.id);

      nextTradeHistory.unshift({
        id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        symbol: pos.symbol,
        stockName: pos.stockName,
        side: 'SELL',
        orderType: 'MARKET',
        shares: pos.shares,
        price: currentPrice,
        totalAmount: proceeds,
        timestamp: new Date().toISOString(),
        realizedPnl,
        realizedPnlPercent,
        strategyTag: pos.strategyTag,
        reason,
        notes: reason === 'STOP_LOSS'
          ? `Automatic Stop Loss triggered at $${pos.stopLossPrice?.toFixed(2)}`
          : `Automatic Take Profit triggered at $${pos.takeProfitPrice?.toFixed(2)}`,
      });

      portfolioChanged = true;
      playAlertChime(reason === 'TAKE_PROFIT' ? 'bull' : 'bear');
      addNotification(
        reason === 'TAKE_PROFIT' ? 'success' : 'warning',
        reason === 'TAKE_PROFIT' ? `🎯 Take Profit Triggered: ${pos.symbol}` : `🛑 Stop Loss Triggered: ${pos.symbol}`,
        `Closed ${pos.shares} shares @ $${currentPrice.toFixed(2)} (${realizedPnl >= 0 ? '+' : ''}$${realizedPnl.toFixed(2)} / ${realizedPnlPercent >= 0 ? '+' : ''}${realizedPnlPercent.toFixed(2)}%)`
      );
    }

    if (portfolioChanged) {
      setPaperPortfolio({
        ...currentPortfolio,
        cashBalance: nextCash,
        positions: nextPositions,
        tradeHistory: nextTradeHistory,
        pendingOrders: nextPendingOrders,
        lastUpdated: new Date().toISOString(),
      });
    }
  }, []);

  // Apply a manual or simulated price change
  const simulatePriceChange = useCallback(
    (symbol: string, newPrice: number) => {
      const sym = symbol.toUpperCase();
      const prev = livePricesRef.current[sym] || {
        price: newPrice,
        previousClose: newPrice,
        change: 0,
        changePercent: 0,
      };

      const diff = newPrice - prev.previousClose;
      const pct = Number(((diff / prev.previousClose) * 100).toFixed(2));
      const tickDirection = newPrice > prev.price ? 'up' : newPrice < prev.price ? 'down' : 'neutral';

      const updated: LivePriceData = {
        price: Number(newPrice.toFixed(2)),
        change: Number(diff.toFixed(2)),
        changePercent: pct,
        previousClose: prev.previousClose,
        lastTickTime: new Date().toLocaleTimeString(),
        tickDirection,
      };

      setLivePrices((p) => ({ ...p, [sym]: updated }));

      // Also update selectedStock if matches
      if (selectedStockRef.current && selectedStockRef.current.symbol === sym) {
        setSelectedStock((curr) =>
          curr
            ? {
                ...curr,
                price: Number(newPrice.toFixed(2)),
                change: Number(diff.toFixed(2)),
                changePercent: pct,
              }
            : null
        );
      }

      checkAlertBreaches(sym, prev.previousClose ? sym : sym, Number(newPrice.toFixed(2)));
      evaluatePaperOrdersAndBrackets(sym, Number(newPrice.toFixed(2)));
    },
    [checkAlertBreaches, evaluatePaperOrdersAndBrackets]
  );

  // Single market tick across all monitored stocks
  const simulateMarketTick = useCallback(() => {
    const monitoredSymbols = new Set<string>();
    watchlistRef.current.forEach((w) => monitoredSymbols.add(w.symbol));
    alertsRef.current.forEach((a) => monitoredSymbols.add(a.symbol));
    if (selectedStockRef.current) {
      monitoredSymbols.add(selectedStockRef.current.symbol);
    }
    paperPortfolioRef.current.positions.forEach((p) => monitoredSymbols.add(p.symbol));
    paperPortfolioRef.current.pendingOrders.forEach((o) => monitoredSymbols.add(o.symbol));

    setLivePrices((prevLive) => {
      const nextLive = { ...prevLive };

      monitoredSymbols.forEach((sym) => {
        const current = nextLive[sym] || {
          price: 150.0,
          change: 0,
          changePercent: 0,
          previousClose: 150.0,
          lastTickTime: new Date().toLocaleTimeString(),
          tickDirection: 'neutral',
        };

        // Realistic stochastic micro-volatility: between -0.4% and +0.4%
        const volatility = 0.0035;
        const randomFactor = (Math.random() - 0.49) * 2; // slightly biased random walk
        const delta = current.price * volatility * randomFactor;
        const newPrice = Number(Math.max(1, current.price + delta).toFixed(2));
        const diff = newPrice - current.previousClose;
        const pct = Number(((diff / current.previousClose) * 100).toFixed(2));
        const tickDirection: 'up' | 'down' | 'neutral' =
          newPrice > current.price ? 'up' : newPrice < current.price ? 'down' : 'neutral';

        nextLive[sym] = {
          price: newPrice,
          change: Number(diff.toFixed(2)),
          changePercent: pct,
          previousClose: current.previousClose,
          lastTickTime: new Date().toLocaleTimeString(),
          tickDirection,
        };

        // Evaluate breaches
        checkAlertBreaches(sym, sym, newPrice);
        evaluatePaperOrdersAndBrackets(sym, newPrice);
      });

      return nextLive;
    });
  }, [checkAlertBreaches, evaluatePaperOrdersAndBrackets]);

  // Real-time interval engine
  useEffect(() => {
    if (!isLiveTickerActive) return;

    const timer = setInterval(() => {
      simulateMarketTick();
    }, tickerIntervalMs);

    return () => clearInterval(timer);
  }, [isLiveTickerActive, tickerIntervalMs, simulateMarketTick]);

  // Trigger instant alert breach for quick testing/demo
  const triggerInstantAlertBreach = (alertId?: string) => {
    let targetAlert = alerts.find((a) => a.id === alertId);
    if (!targetAlert) {
      targetAlert = alerts.find((a) => a.status === 'ACTIVE') || alerts[0];
    }

    if (!targetAlert) {
      // Create a fast active alert for NVDA
      const newAlert = addPriceAlert({
        symbol: 'NVDA',
        stockName: 'NVIDIA Corporation',
        targetPrice: 135.0,
        condition: 'ABOVE',
        note: 'Instant test demonstration',
      });
      targetAlert = newAlert;
    }

    // Calculate a breach price that definitively crosses the threshold
    const breachPrice =
      targetAlert.condition === 'ABOVE'
        ? Number((targetAlert.targetPrice + 0.75).toFixed(2))
        : Number((targetAlert.targetPrice - 0.75).toFixed(2));

    simulatePriceChange(targetAlert.symbol, breachPrice);
  };

  const addPriceAlert = (alertData: {
    symbol: string;
    stockName: string;
    targetPrice: number;
    condition: AlertCondition;
    note?: string;
  }): PriceAlert => {
    const id = `alert-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newAlert: PriceAlert = {
      id,
      symbol: alertData.symbol.toUpperCase(),
      stockName: alertData.stockName,
      targetPrice: Number(alertData.targetPrice.toFixed(2)),
      condition: alertData.condition,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE',
      note: alertData.note,
    };

    setAlerts((prev) => [newAlert, ...prev]);
    addNotification(
      'success',
      'Price Alert Created',
      `Alert set for ${newAlert.symbol} ${newAlert.condition === 'ABOVE' ? '≥' : '≤'} $${newAlert.targetPrice.toFixed(2)}.`
    );
    return newAlert;
  };

  const addBatchPriceAlerts = (
    alertList: Array<{
      symbol: string;
      stockName: string;
      targetPrice: number;
      condition: AlertCondition;
      note?: string;
    }>,
    options: { replaceExisting?: boolean; strategyLabel?: string } = {}
  ): PriceAlert[] => {
    if (!alertList || alertList.length === 0) return [];

    const newAlerts: PriceAlert[] = alertList.map((item, idx) => ({
      id: `alert-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      symbol: item.symbol.toUpperCase(),
      stockName: item.stockName,
      targetPrice: Number(item.targetPrice.toFixed(2)),
      condition: item.condition,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE',
      note: item.note,
    }));

    setAlerts((prev) => {
      let base = prev;
      if (options.replaceExisting) {
        const incomingSymbols = new Set(newAlerts.map((a) => a.symbol));
        // Remove existing ACTIVE alerts for these symbols to avoid cluttered duplicates
        base = prev.filter((a) => !(incomingSymbols.has(a.symbol) && a.status === 'ACTIVE'));
      }
      return [...newAlerts, ...base];
    });

    const strategyText = options.strategyLabel ? ` (${options.strategyLabel})` : '';
    addNotification(
      'success',
      'Watchlist Target Alerts Active',
      `Armed price target alerts for ${newAlerts.length} stock${newAlerts.length > 1 ? 's' : ''}${strategyText}. Real-time monitoring enabled.`
    );

    return newAlerts;
  };

  const clearAlertsForSymbols = (symbols: string[]) => {
    if (!symbols || symbols.length === 0) return;
    const targetSet = new Set(symbols.map((s) => s.toUpperCase()));
    setAlerts((prev) => prev.filter((a) => !targetSet.has(a.symbol)));
    addNotification('info', 'Alerts Cleared', `Removed all price thresholds for ${symbols.length} assets.`);
  };

  const updatePriceAlert = (id: string, updates: Partial<PriceAlert>) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
    );
    addNotification('info', 'Alert Updated', 'Target threshold saved.');
  };

  const removePriceAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    addNotification('info', 'Alert Removed', 'Price threshold deleted.');
  };

  const rearmPriceAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: 'ACTIVE', breachPrice: undefined, triggeredAt: undefined } : a
      )
    );
    addNotification('success', 'Alert Re-Armed', 'Threshold is actively monitoring.');
  };

  const toggleMuteAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: a.status === 'MUTED' ? 'ACTIVE' : 'MUTED' } : a
      )
    );
  };

  const clearTriggeredAlerts = () => {
    setAlerts((prev) => prev.filter((a) => a.status !== 'TRIGGERED'));
    addNotification('info', 'Cleared Triggered Alerts', 'All completed alerts removed.');
  };

  const openAlertModal = (symbol?: string) => {
    setAlertModalTargetSymbol(symbol ? symbol.toUpperCase() : selectedSymbol);
    setIsAlertModalOpen(true);
  };

  const closeAlertModal = () => {
    setIsAlertModalOpen(false);
    setAlertModalTargetSymbol(null);
  };

  // Trade Modal Control
  const openTradeModal = useCallback(
    (symbol?: string, side: OrderSide = 'BUY') => {
      setTradeModalSymbol(symbol ? symbol.toUpperCase() : selectedSymbol);
      setTradeModalSide(side);
      setIsTradeModalOpen(true);
    },
    [selectedSymbol]
  );

  const closeTradeModal = useCallback(() => {
    setIsTradeModalOpen(false);
    setTradeModalSymbol(null);
  }, []);

  // Execute Paper Trade (Market or Limit)
  const executePaperTrade = useCallback(
    (order: {
      symbol: string;
      stockName: string;
      side: OrderSide;
      orderType: OrderType;
      shares: number;
      limitPrice?: number;
      stopLossPrice?: number;
      takeProfitPrice?: number;
      strategyTag?: StrategyTag;
      notes?: string;
    }) => {
      const sym = order.symbol.toUpperCase();
      const currentPrice =
        livePricesRef.current[sym]?.price || selectedStockRef.current?.price || 150.0;
      const strategy: StrategyTag = order.strategyTag || 'Discretionary';

      if (order.orderType === 'LIMIT' && order.limitPrice) {
        const pendingOrder: PendingLimitOrder = {
          id: `order-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          symbol: sym,
          stockName: order.stockName,
          side: order.side,
          shares: order.shares,
          limitPrice: Number(order.limitPrice.toFixed(2)),
          createdAt: new Date().toISOString(),
          strategyTag: strategy,
          stopLossPrice: order.stopLossPrice ? Number(order.stopLossPrice.toFixed(2)) : undefined,
          takeProfitPrice: order.takeProfitPrice ? Number(order.takeProfitPrice.toFixed(2)) : undefined,
          status: 'PENDING',
        };

        setPaperPortfolio((prev) => ({
          ...prev,
          pendingOrders: [pendingOrder, ...prev.pendingOrders],
          lastUpdated: new Date().toISOString(),
        }));

        addNotification(
          'info',
          `📝 Limit ${order.side} Placed`,
          `${order.shares} ${sym} @ $${order.limitPrice.toFixed(2)} (Current: $${currentPrice.toFixed(2)})`
        );
        return {
          success: true,
          message: `Limit ${order.side} order placed for ${order.shares} ${sym} @ $${order.limitPrice.toFixed(2)}`,
        };
      }

      // Immediate Market Execution
      const fillPrice = currentPrice;
      const totalAmount = Number((order.shares * fillPrice).toFixed(2));

      if (order.side === 'BUY') {
        if (paperPortfolioRef.current.cashBalance < totalAmount) {
          const msg = `Insufficient Buying Power: Required $${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}, available cash is $${paperPortfolioRef.current.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
          addNotification('error', 'Order Rejected', msg);
          return { success: false, message: msg };
        }

        setPaperPortfolio((prev) => {
          const nextCash = Number((prev.cashBalance - totalAmount).toFixed(2));
          const existingIdx = prev.positions.findIndex((p) => p.symbol === sym);
          let nextPositions = [...prev.positions];

          if (existingIdx >= 0) {
            const currentPos = prev.positions[existingIdx];
            const newShares = currentPos.shares + order.shares;
            const newCost = Number((currentPos.totalCost + totalAmount).toFixed(2));
            nextPositions[existingIdx] = {
              ...currentPos,
              shares: newShares,
              totalCost: newCost,
              averageEntryPrice: Number((newCost / newShares).toFixed(2)),
              stopLossPrice: order.stopLossPrice !== undefined ? order.stopLossPrice : currentPos.stopLossPrice,
              takeProfitPrice: order.takeProfitPrice !== undefined ? order.takeProfitPrice : currentPos.takeProfitPrice,
            };
          } else {
            nextPositions.unshift({
              id: `pos-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
              symbol: sym,
              stockName: order.stockName,
              shares: order.shares,
              averageEntryPrice: fillPrice,
              totalCost: totalAmount,
              openedAt: new Date().toISOString(),
              stopLossPrice: order.stopLossPrice,
              takeProfitPrice: order.takeProfitPrice,
              strategyTag: strategy,
              notes: order.notes,
            });
          }

          const tradeRecord: PaperTradeRecord = {
            id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            symbol: sym,
            stockName: order.stockName,
            side: 'BUY',
            orderType: 'MARKET',
            shares: order.shares,
            price: fillPrice,
            totalAmount,
            timestamp: new Date().toISOString(),
            strategyTag: strategy,
            reason: 'MANUAL',
            notes: order.notes,
          };

          return {
            ...prev,
            cashBalance: nextCash,
            positions: nextPositions,
            tradeHistory: [tradeRecord, ...prev.tradeHistory],
            lastUpdated: new Date().toISOString(),
          };
        });

        playAlertChime('bull');
        addNotification(
          'success',
          `✅ Market Buy Filled: ${sym}`,
          `Bought ${order.shares} shares @ $${fillPrice.toFixed(2)} ($${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })})`
        );
        return { success: true, message: `Bought ${order.shares} ${sym} @ $${fillPrice.toFixed(2)}` };
      } else {
        // SELL
        const pos = paperPortfolioRef.current.positions.find((p) => p.symbol === sym);
        if (!pos || pos.shares < order.shares) {
          const msg = `Insufficient Shares: You hold ${pos ? pos.shares : 0} shares of ${sym}, but requested to sell ${order.shares}`;
          addNotification('error', 'Order Rejected', msg);
          return { success: false, message: msg };
        }

        const costBasis = Number((order.shares * pos.averageEntryPrice).toFixed(2));
        const realizedPnl = Number((totalAmount - costBasis).toFixed(2));
        const realizedPnlPercent = Number((((fillPrice - pos.averageEntryPrice) / pos.averageEntryPrice) * 100).toFixed(2));

        setPaperPortfolio((prev) => {
          const nextCash = Number((prev.cashBalance + totalAmount).toFixed(2));
          const nextPositions = prev.positions
            .map((p) => {
              if (p.symbol === sym) {
                const remShares = p.shares - order.shares;
                const remCost = Number((p.totalCost - costBasis).toFixed(2));
                return {
                  ...p,
                  shares: remShares,
                  totalCost: remCost,
                };
              }
              return p;
            })
            .filter((p) => p.shares > 0);

          const tradeRecord: PaperTradeRecord = {
            id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            symbol: sym,
            stockName: order.stockName,
            side: 'SELL',
            orderType: 'MARKET',
            shares: order.shares,
            price: fillPrice,
            totalAmount,
            timestamp: new Date().toISOString(),
            realizedPnl,
            realizedPnlPercent,
            strategyTag: strategy,
            reason: 'MANUAL',
            notes: order.notes,
          };

          return {
            ...prev,
            cashBalance: nextCash,
            positions: nextPositions,
            tradeHistory: [tradeRecord, ...prev.tradeHistory],
            lastUpdated: new Date().toISOString(),
          };
        });

        playAlertChime(realizedPnl >= 0 ? 'bull' : 'bear');
        addNotification(
          realizedPnl >= 0 ? 'success' : 'warning',
          `✅ Market Sell Filled: ${sym}`,
          `Sold ${order.shares} shares @ $${fillPrice.toFixed(2)} (P&L: ${realizedPnl >= 0 ? '+' : ''}$${realizedPnl.toFixed(2)} / ${realizedPnlPercent >= 0 ? '+' : ''}${realizedPnlPercent.toFixed(2)}%)`
        );
        return { success: true, message: `Sold ${order.shares} ${sym} @ $${fillPrice.toFixed(2)} (P&L: $${realizedPnl.toFixed(2)})` };
      }
    },
    []
  );

  // Close or trim position
  const closePaperPosition = useCallback(
    (positionId: string, sharesToClose?: number) => {
      const pos = paperPortfolioRef.current.positions.find((p) => p.id === positionId);
      if (!pos) {
        return { success: false, message: 'Position not found' };
      }
      const qty =
        sharesToClose && sharesToClose > 0 ? Math.min(sharesToClose, pos.shares) : pos.shares;
      return executePaperTrade({
        symbol: pos.symbol,
        stockName: pos.stockName,
        side: 'SELL',
        orderType: 'MARKET',
        shares: qty,
        strategyTag: pos.strategyTag,
        notes:
          sharesToClose && sharesToClose < pos.shares
            ? 'Trimmed 50% position'
            : 'Closed entire open position',
      });
    },
    [executePaperTrade]
  );

  // Update position stop loss & take profit
  const updatePositionBrackets = useCallback(
    (positionId: string, stopLossPrice?: number, takeProfitPrice?: number) => {
      setPaperPortfolio((prev) => ({
        ...prev,
        positions: prev.positions.map((p) => {
          if (p.id === positionId) {
            return {
              ...p,
              stopLossPrice: stopLossPrice !== undefined ? stopLossPrice : p.stopLossPrice,
              takeProfitPrice: takeProfitPrice !== undefined ? takeProfitPrice : p.takeProfitPrice,
            };
          }
          return p;
        }),
        lastUpdated: new Date().toISOString(),
      }));
      addNotification('info', 'Risk Brackets Updated', 'Updated Stop Loss / Take Profit thresholds for position.');
    },
    []
  );

  // Cancel pending order
  const cancelPendingOrder = useCallback((orderId: string) => {
    setPaperPortfolio((prev) => ({
      ...prev,
      pendingOrders: prev.pendingOrders.filter((o) => o.id !== orderId),
      lastUpdated: new Date().toISOString(),
    }));
    addNotification('info', 'Order Cancelled', 'Pending limit order removed.');
  }, []);

  // Reset portfolio
  const resetPaperPortfolio = useCallback((initialCapital: number = 100000) => {
    const resetState: PaperPortfolio = {
      cashBalance: initialCapital,
      initialCapital,
      positions: [],
      tradeHistory: [],
      pendingOrders: [],
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    setPaperPortfolio(resetState);
    addNotification(
      'success',
      'Portfolio Reset',
      `Paper account restored to clean cash balance of $${initialCapital.toLocaleString('en-US')}.`
    );
  }, []);

  // Seed sample diversified portfolio for rich treemap & analytics
  const seedSamplePortfolio = useCallback(() => {
    const samplePositions: PaperPosition[] = [
      {
        id: 'sample-pos-1',
        symbol: 'NVDA',
        stockName: 'NVIDIA Corporation',
        shares: 90,
        averageEntryPrice: 118.50,
        totalCost: 10665.00,
        openedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        stopLossPrice: 112.00,
        takeProfitPrice: 155.00,
        strategyTag: 'AI Model Signal',
        notes: 'Targeting next-gen Blackwell GPU datacenter demand',
      },
      {
        id: 'sample-pos-2',
        symbol: 'AAPL',
        stockName: 'Apple Inc.',
        shares: 60,
        averageEntryPrice: 216.00,
        totalCost: 12960.00,
        openedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        stopLossPrice: 205.00,
        takeProfitPrice: 245.00,
        strategyTag: 'Trend Following',
        notes: 'iPhone 16 AI integration supercycle thesis',
      },
      {
        id: 'sample-pos-3',
        symbol: 'MSFT',
        stockName: 'Microsoft Corp.',
        shares: 35,
        averageEntryPrice: 456.00,
        totalCost: 15960.00,
        openedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        stopLossPrice: 430.00,
        takeProfitPrice: 490.00,
        strategyTag: 'Earnings / Fundamental',
        notes: 'Azure cloud gross margins acceleration',
      },
      {
        id: 'sample-pos-4',
        symbol: 'TSLA',
        stockName: 'Tesla Inc.',
        shares: 55,
        averageEntryPrice: 242.00,
        totalCost: 13310.00,
        openedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
        stopLossPrice: 195.00,
        takeProfitPrice: 280.00,
        strategyTag: 'Momentum Breakout',
        notes: 'Robotaxi autonomy catalyst anticipation',
      },
      {
        id: 'sample-pos-5',
        symbol: 'AMZN',
        stockName: 'Amazon.com Inc.',
        shares: 70,
        averageEntryPrice: 172.50,
        totalCost: 12075.00,
        openedAt: new Date(Date.now() - 6 * 86400000).toISOString(),
        stopLossPrice: 162.00,
        takeProfitPrice: 205.00,
        strategyTag: 'Trend Following',
        notes: 'AWS growth re-acceleration and retail cost efficiencies',
      },
      {
        id: 'sample-pos-6',
        symbol: 'GOOGL',
        stockName: 'Alphabet Inc.',
        shares: 50,
        averageEntryPrice: 176.80,
        totalCost: 8840.00,
        openedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
        stopLossPrice: 158.00,
        takeProfitPrice: 195.00,
        strategyTag: 'Discretionary',
        notes: 'Search ad durability and Gemini ecosystem moat',
      },
      {
        id: 'sample-pos-7',
        symbol: 'META',
        stockName: 'Meta Platforms',
        shares: 25,
        averageEntryPrice: 478.00,
        totalCost: 11950.00,
        openedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
        stopLossPrice: 450.00,
        takeProfitPrice: 560.00,
        strategyTag: 'AI Model Signal',
        notes: 'Advantage+ AI advertising conversion lifts',
      },
      {
        id: 'sample-pos-8',
        symbol: 'AMD',
        stockName: 'Advanced Micro Devices',
        shares: 45,
        averageEntryPrice: 161.50,
        totalCost: 7267.50,
        openedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        stopLossPrice: 142.00,
        takeProfitPrice: 185.00,
        strategyTag: 'Mean Reversion',
        notes: 'MI300 AI accelerator market share gains',
      },
    ];

    const initialCapital = 100000.00;
    const investedCapital = samplePositions.reduce((acc, p) => acc + p.totalCost, 0);
    const cashBalance = Number((initialCapital - investedCapital).toFixed(2));

    const samplePortfolio: PaperPortfolio = {
      cashBalance: Math.max(0, cashBalance),
      initialCapital,
      positions: samplePositions,
      tradeHistory: [
        {
          id: 'hist-seed-1',
          symbol: 'NVDA',
          stockName: 'NVIDIA Corp.',
          side: 'BUY',
          orderType: 'MARKET',
          shares: 90,
          price: 118.50,
          totalAmount: 10665.00,
          timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
          strategyTag: 'AI Model Signal',
          reason: 'MANUAL',
          notes: 'Initial position opened',
        },
      ],
      pendingOrders: [],
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      lastUpdated: new Date().toISOString(),
    };

    setPaperPortfolio(samplePortfolio);
    addNotification(
      'success',
      'Sample Portfolio Loaded',
      'Loaded 8 diversified positions across Tech, AI, Cloud, and Consumer for treemap analysis.'
    );
  }, []);

  const addToWatchlist = (symbol: string, name: string) => {
    if (!watchlist.some((w) => w.symbol === symbol.toUpperCase())) {
      const updated = [...watchlist, { symbol: symbol.toUpperCase(), name, addedAt: new Date().toISOString() }];
      setWatchlist(updated);
      try {
        localStorage.setItem('nexora_watchlist', JSON.stringify(updated));
      } catch (e) {}
      addNotification('success', 'Added to Watchlist', `${symbol.toUpperCase()} has been saved to your active monitor.`);
    }
  };

  const removeFromWatchlist = (symbol: string) => {
    const updated = watchlist.filter((w) => w.symbol !== symbol.toUpperCase());
    setWatchlist(updated);
    try {
      localStorage.setItem('nexora_watchlist', JSON.stringify(updated));
    } catch (e) {}
    addNotification('info', 'Removed from Watchlist', `${symbol.toUpperCase()} removed.`);
  };

  const isInWatchlist = (symbol: string) => {
    return watchlist.some((w) => w.symbol === symbol.toUpperCase());
  };

  const toggleIndicator = (key: keyof IndicatorSettings) => {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const saveChartSettings = useCallback((custom?: Partial<SavedChartSettings>): boolean => {
    try {
      const volMAVal = custom?.showVolMA !== undefined
        ? custom.showVolMA
        : (localStorage.getItem('nexora_chart_vol_ma') !== 'false');

      const settingsToSave: SavedChartSettings = {
        indicators: custom?.indicators ? { ...indicators, ...custom.indicators } : indicators,
        chartType: custom?.chartType || chartType,
        timeframe: custom?.timeframe || timeframe,
        selectedModel: custom?.selectedModel || selectedModel,
        selectedHorizon: custom?.selectedHorizon || selectedHorizon,
        showVolMA: volMAVal,
        savedAt: new Date().toISOString(),
      };

      localStorage.setItem('nexora_chart_settings', JSON.stringify(settingsToSave));
      setLastSavedSettingsTime(settingsToSave.savedAt);
      addNotification(
        'success',
        'Settings Saved',
        'Your preferred technical indicators and chart view state have been saved to local storage.'
      );
      return true;
    } catch (err) {
      console.error('Failed to save chart settings:', err);
      addNotification(
        'error',
        'Save Failed',
        'Unable to persist chart settings to local storage.'
      );
      return false;
    }
  }, [indicators, chartType, timeframe, selectedModel, selectedHorizon]);

  const resetChartSettings = useCallback(() => {
    try {
      localStorage.removeItem('nexora_chart_settings');
      setIndicators(DEFAULT_INDICATORS);
      setChartType('candlestick');
      setTimeframe('6M');
      setSelectedModel('xgboost');
      setSelectedHorizon('30D');
      setLastSavedSettingsTime(null);
      addNotification(
        'info',
        'Settings Reset',
        'Chart indicators and view preferences have been restored to defaults.'
      );
    } catch (e) {
      console.error('Failed to reset chart settings:', e);
    }
  }, []);

  // Sync theme with document attributes and persistence
  useEffect(() => {
    try {
      localStorage.setItem('nexora_theme', theme);
    } catch (e) {
      // ignore
    }
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'porcelain-ivory') {
      document.documentElement.classList.add('theme-day-trader');
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.remove('theme-deep-space');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.add('theme-deep-space');
      document.documentElement.classList.remove('theme-day-trader');
    }
  }, [theme]);

  const themeMeta: Record<ThemeMode, { title: string; desc: string }> = {
    'obsidian-gold': {
      title: 'Obsidian Gold Theme',
      desc: 'Warm obsidian canvas with burnished champagne gold and precision teal.',
    },
    'porcelain-ivory': {
      title: 'Porcelain Ivory Theme',
      desc: 'Crisp archival daylight theme with deep bronze-gold contrast.',
    },
    'midnight-emerald': {
      title: 'Midnight Emerald Theme',
      desc: 'Deep forest pine dark palette with luminous emerald and gold highlights.',
    },
    'copper-slate': {
      title: 'Copper Espresso Theme',
      desc: 'Warm architectural charcoal paired with burnished copper accents.',
    },
  };

  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
    const meta = themeMeta[newTheme];
    addNotification('info', meta.title, meta.desc);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const nextTheme: ThemeMode = prev === 'porcelain-ivory' ? 'obsidian-gold' : 'porcelain-ivory';
      const meta = themeMeta[nextTheme];
      addNotification('info', meta.title, meta.desc);
      return nextTheme;
    });
  }, []);

  // Keyboard shortcut Cmd/Ctrl + K for search modal, Alt + T for theme switcher
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.altKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        toggleTheme();
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, toggleTheme]);

  // Load stock overview and prediction
  const refreshStockData = async (symbolToLoad: string = selectedSymbol) => {
    setIsLoadingStock(true);
    try {
      const [overview, history] = await Promise.all([
        api.getStockOverview(symbolToLoad),
        api.getStockHistory(symbolToLoad, 365),
      ]);
      setSelectedStock(overview);
      setStockHistory(history);

      setIsLoadingPrediction(true);
      const prediction = await api.getPrediction(symbolToLoad, selectedModel, selectedHorizon);
      setCurrentPrediction(prediction);
    } catch (err: any) {
      console.error('Error fetching stock data:', err);
      addNotification('error', 'Data Fetch Error', `Could not load ${symbolToLoad} historical data. Falling back to cached state.`);
    } finally {
      setIsLoadingStock(false);
      setIsLoadingPrediction(false);
    }
  };

  // When selectedSymbol or model or horizon changes, reload
  useEffect(() => {
    refreshStockData(selectedSymbol);
  }, [selectedSymbol, selectedModel, selectedHorizon]);

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        selectedSymbol,
        setSelectedSymbol,
        selectedStock,
        stockHistory,
        currentPrediction,
        timeframe,
        setTimeframe,
        chartType,
        setChartType,
        selectedModel,
        setSelectedModel,
        selectedHorizon,
        setSelectedHorizon,
        indicators,
        toggleIndicator,
        saveChartSettings,
        resetChartSettings,
        lastSavedSettingsTime,
        hasSavedSettings: !!lastSavedSettingsTime,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        isInWatchlist,
        isSearchOpen,
        setIsSearchOpen,
        demoMode,
        setDemoMode,
        theme,
        setTheme,
        toggleTheme,
        isDayTrader: theme === 'porcelain-ivory',
        toggleDayTraderMode: toggleTheme,
        isLoadingStock,
        isLoadingPrediction,
        refreshStockData,
        notifications,
        addNotification,
        removeNotification,

        // Real-time price alerting
        alerts,
        alertHistory,
        livePrices,
        isLiveTickerActive,
        setIsLiveTickerActive,
        tickerIntervalMs,
        setTickerIntervalMs,
        browserNotificationPermission,
        requestNotificationPermission,
        sendTestNotification,
        addPriceAlert,
        addBatchPriceAlerts,
        clearAlertsForSymbols,
        updatePriceAlert,
        removePriceAlert,
        rearmPriceAlert,
        toggleMuteAlert,
        clearTriggeredAlerts,
        simulatePriceChange,
        simulateMarketTick,
        triggerInstantAlertBreach,
        isAlertModalOpen,
        setIsAlertModalOpen,
        alertModalTargetSymbol,
        openAlertModal,
        closeAlertModal,

        // Portfolio Simulation & Paper Trading
        paperPortfolio,
        executePaperTrade,
        closePaperPosition,
        updatePositionBrackets,
        cancelPendingOrder,
        resetPaperPortfolio,
        seedSamplePortfolio,
        isTradeModalOpen,
        setIsTradeModalOpen,
        tradeModalSymbol,
        tradeModalSide,
        openTradeModal,
        closeTradeModal,
      }}
    >
      <div className={theme === 'porcelain-ivory' ? 'theme-day-trader' : 'dark theme-deep-space'}>{children}</div>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
