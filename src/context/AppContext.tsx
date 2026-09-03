import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  StockSummary,
  PricePoint,
  StockPredictionResult,
  ModelType,
  PredictionHorizon,
  TimeFrame,
  ChartType,
  WatchlistItem,
} from '../types/stock';
import { api } from '../services/api';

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

  const addNotification = (type: ToastNotification['type'], title: string, message: string) => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    setNotifications((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeNotification(id);
    }, 4500);
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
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
