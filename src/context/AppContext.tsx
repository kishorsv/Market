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
  | 'technicals'
  | 'models'
  | 'backtest'
  | 'compare'
  | 'watchlist'
  | 'analyst'
  | 'reports'
  | 'about';

interface IndicatorSettings {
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
  watchlist: WatchlistItem[];
  addToWatchlist: (symbol: string, name: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  isInWatchlist: (symbol: string) => boolean;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<AppPage>('landing');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NVDA');
  const [selectedStock, setSelectedStock] = useState<StockSummary | null>(null);
  const [stockHistory, setStockHistory] = useState<PricePoint[]>([]);
  const [currentPrediction, setCurrentPrediction] = useState<StockPredictionResult | null>(null);
  const [timeframe, setTimeframe] = useState<TimeFrame>('6M');
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [selectedModel, setSelectedModel] = useState<ModelType>('xgboost');
  const [selectedHorizon, setSelectedHorizon] = useState<PredictionHorizon>('30D');
  const [indicators, setIndicators] = useState<IndicatorSettings>(DEFAULT_INDICATORS);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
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
    },
    [checkAlertBreaches]
  );

  // Single market tick across all monitored stocks
  const simulateMarketTick = useCallback(() => {
    const monitoredSymbols = new Set<string>();
    watchlistRef.current.forEach((w) => monitoredSymbols.add(w.symbol));
    alertsRef.current.forEach((a) => monitoredSymbols.add(a.symbol));
    if (selectedStockRef.current) {
      monitoredSymbols.add(selectedStockRef.current.symbol);
    }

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
      });

      return nextLive;
    });
  }, [checkAlertBreaches]);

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

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Keyboard shortcut Cmd/Ctrl + K for search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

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
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        isInWatchlist,
        isSearchOpen,
        setIsSearchOpen,
        demoMode,
        setDemoMode,
        theme,
        toggleTheme,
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
      }}
    >
      <div className={theme === 'dark' ? 'dark' : ''}>{children}</div>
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
