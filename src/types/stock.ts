export type TimeFrame = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y' | 'ALL';
export type ChartType = 'candlestick' | 'area' | 'line';
export type PredictionHorizon = '1D' | '7D' | '14D' | '30D' | '90D';
export type ModelType = 'baseline' | 'linear_regression' | 'random_forest' | 'xgboost' | 'lstm';
export type MarketRegime = 'Strong Bull Trend' | 'Moderate Bull' | 'Range-Bound / Neutral' | 'Moderate Bear' | 'High-Volatility Compression';
export type SignalDirection = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

export interface PricePoint {
  timestamp: string; // ISO or YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap?: number;
  change?: number;
  changePercent?: number;
  // Computed technicals on point
  sma20?: number;
  sma50?: number;
  sma200?: number;
  ema12?: number;
  ema26?: number;
  rsi?: number;
  macd?: number;
  macdSignal?: number;
  macdHist?: number;
  bbUpper?: number;
  bbLower?: number;
  bbMiddle?: number;
  atr?: number;
  obv?: number;
}

export interface StockSummary {
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
  industry: string;
  country: string;
  currency: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  volume: number;
  avgVolume: number;
  marketCap: number;
  peRatio: number;
  forwardPE: number;
  eps: number;
  dividendYield: number;
  beta: number;
  revenue: number;
  profitMargin: number;
  debtToEquity: number;
  freeCashFlow: number;
  logoUrl?: string;
  description: string;
  aiSignal: {
    direction: SignalDirection;
    confidence: 'HIGH' | 'MODERATE' | 'LOW';
    uncertainty: 'LOW' | 'MEDIUM' | 'HIGH';
    score: number; // 0 to 100
    targetPrice30d: number;
    expectedReturn30d: number;
  };
  ytdChangePercent?: number;
}

export interface PredictionPoint {
  date: string;
  estimatedPrice: number;
  upperBand80: number;
  lowerBand80: number;
  upperBand95: number;
  lowerBand95: number;
  historicalClose?: number;
}

export interface FeatureContribution {
  name: string;
  category: 'Momentum' | 'Trend' | 'Volatility' | 'Volume' | 'Sentiment' | 'Macro';
  contribution: number; // -1.0 to 1.0
  importance: number; // 0 to 100
  signal: SignalDirection;
  description: string;
}

export interface StockPredictionResult {
  symbol: string;
  model: ModelType;
  modelName: string;
  generatedAt: string;
  currentPrice: number;
  horizon: PredictionHorizon;
  estimatedDirection: SignalDirection;
  direction?: SignalDirection;
  targetPrice: number;
  targetPriceRange: {
    min: number;
    max: number;
  };
  confidenceInterval?: {
    lower80: number;
    upper80: number;
  };
  expectedReturnPercent: number;
  confidenceScore: number; // 0 to 100%
  confidence?: number;
  confidenceLevel: 'HIGH' | 'MODERATE' | 'LOW';
  uncertaintyLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  uncertaintyScore: number; // percentage
  marketRegime: MarketRegime;
  forecastPoints: PredictionPoint[];
  predictions?: PredictionPoint[];
  featureContributions: FeatureContribution[];
  anomaliesDetected: {
    type: 'VOLUME_SPIKE' | 'VOLATILITY_EXPANSION' | 'MOMENTUM_DIVERGENCE' | 'PRICE_GAP';
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    message: string;
    date: string;
  }[];
  explanation: {
    headline: string;
    summary: string;
    bullishDrivers: string[];
    bearishRisks: string[];
    caveat: string;
  };
}

export interface ModelMetrics {
  id: ModelType;
  name: string;
  category: 'Baseline' | 'Classical ML' | 'Ensemble Trees' | 'Deep Learning';
  version: string;
  trainedAt: string;
  datasetSize: number;
  trainSamples: number;
  testSamples: number;
  mae: number;
  rmse: number;
  mape: number;
  directionalAccuracy: number; // e.g. 74.2%
  precision: number;
  recall: number;
  f1Score: number;
  trainingTimeMs: number;
  confusionMatrix: {
    truePositive: number;
    falsePositive: number;
    trueNegative: number;
    falseNegative: number;
  };
  featureImportances: {
    feature: string;
    importance: number; // 0 to 1
  }[];
  description: string;
  strengths: string[];
  limitations: string[];
}

export type BacktestStrategy = 'ai_directional' | 'rsi_momentum' | 'macd_crossover' | 'bollinger_breakout' | 'buy_and_hold';

export interface BacktestConfig {
  symbol: string;
  strategy: BacktestStrategy;
  startDate: string;
  endDate: string;
  initialCapital: number;
  tradeFeePercent: number;
  stopLossPercent?: number;
  takeProfitPercent?: number;
  rebalanceFrequency?: 'daily' | 'weekly' | 'signal_triggered';
}

export interface BacktestTrade {
  id: string;
  date: string;
  type: 'BUY' | 'SELL';
  price: number;
  shares: number;
  amount: number;
  fee: number;
  reason: string;
  pnl?: number;
  returnPercent?: number;
}

export interface BacktestResult {
  config: BacktestConfig;
  initialCapital: number;
  finalCapital: number;
  totalReturn: number;
  totalReturnPercent: number;
  benchmarkReturnPercent: number; // S&P 500 or Buy & Hold
  annualizedReturnPercent: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  sortinoRatio: number;
  winRatePercent: number;
  profitFactor: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  averageTradeReturnPercent: number;
  equityCurve: {
    date: string;
    portfolioValue: number;
    benchmarkValue: number;
    cash: number;
    drawdownPercent: number;
  }[];
  trades: BacktestTrade[];
}

export interface SentimentData {
  symbol: string;
  overallMood: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  score: number; // -100 to +100
  positivePercent: number;
  neutralPercent: number;
  negativePercent: number;
  newsVolume24h: number;
  sentimentTrend: 'IMPROVING' | 'STABLE' | 'DETERIORATING';
  headlines: {
    id: string;
    title: string;
    source: string;
    url?: string;
    publishedAt: string;
    sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    impactScore: number; // 1 to 5
    summary: string;
  }[];
}

export type FearGreedClassification = 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';

export interface FearAndGreedHistoricalPoint {
  date: string;
  score: number;
  rating: FearGreedClassification;
}

export interface FearAndGreedMarketDriver {
  name: string;
  category: string;
  value: string;
  sentiment: 'BULLISH' | 'NEUTRAL' | 'BEARISH';
  impact: string;
  description: string;
}

export interface FearAndGreedData {
  score: number; // 0 to 100
  rating: FearGreedClassification;
  timestamp: string;
  previousClose: number;
  oneWeekAgo: number;
  oneMonthAgo: number;
  oneYearAgo: number;
  timeUntilNextUpdate?: string;
  source: string;
  isRealTime: boolean;
  historicalData: FearAndGreedHistoricalPoint[];
  marketDrivers: FearAndGreedMarketDriver[];
  contrarianSignal: {
    bias: 'OVERSOLD_ACCUMULATION' | 'BALANCED' | 'OVERBOUGHT_DEFENSIVE';
    headline: string;
    advice: string;
  };
}

export interface SectorPerformance {
  sector: string;
  change1D: number;
  change1W: number;
  change1M: number;
  change1Y: number;
  marketCapTrillion: number;
  topStockSymbol: string;
  topStockChange: number;
  status: 'LEADER' | 'OUTPERFORMER' | 'NEUTRAL' | 'UNDERPERFORMER' | 'LAGGARD';
}

export interface MarketIndex {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  sparkline: number[];
  high52w: number;
  low52w: number;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  addedAt: string;
  targetBuyPrice?: number;
  targetSellPrice?: number;
  notes?: string;
}

export type AlertCondition = 'ABOVE' | 'BELOW';

export interface PriceAlert {
  id: string;
  symbol: string;
  stockName: string;
  targetPrice: number;
  condition: AlertCondition;
  createdAt: string;
  triggeredAt?: string;
  status: 'ACTIVE' | 'TRIGGERED' | 'MUTED';
  breachPrice?: number;
  note?: string;
  browserNotificationSent?: boolean;
}

export interface AlertTriggerEvent {
  id: string;
  alertId: string;
  symbol: string;
  stockName: string;
  targetPrice: number;
  breachPrice: number;
  condition: AlertCondition;
  timestamp: string;
  browserNotificationSent: boolean;
}

export interface AIReport {
  id: string;
  symbol: string;
  stockName: string;
  generatedAt: string;
  currentPrice: number;
  recommendationHorizon: string;
  executiveSummary: string;
  technicalHighlights: string[];
  mlModelSignals: {
    model: string;
    signal: SignalDirection;
    targetPrice: number;
    accuracy: number;
  }[];
  riskFactors: string[];
  fundamentalHealthScore: number; // 0 to 100
  sentimentSummary: string;
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  content: string;
  groundingSources?: { title: string; url: string }[];
  contextSymbol?: string;
  isStreaming?: boolean;
}

// Portfolio Simulation & Paper Trading Types
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderSide = 'BUY' | 'SELL';
export type StrategyTag =
  | 'AI Model Signal'
  | 'Momentum Breakout'
  | 'Mean Reversion'
  | 'Trend Following'
  | 'Earnings / Fundamental'
  | 'Discretionary';

export interface PaperPosition {
  id: string;
  symbol: string;
  stockName: string;
  shares: number;
  averageEntryPrice: number;
  totalCost: number;
  openedAt: string;
  stopLossPrice?: number;
  takeProfitPrice?: number;
  strategyTag: StrategyTag;
  notes?: string;
}

export interface PaperTradeRecord {
  id: string;
  symbol: string;
  stockName: string;
  side: OrderSide;
  orderType: OrderType;
  shares: number;
  price: number;
  totalAmount: number;
  timestamp: string;
  realizedPnl?: number;
  realizedPnlPercent?: number;
  strategyTag: StrategyTag;
  reason?: 'MANUAL' | 'TAKE_PROFIT' | 'STOP_LOSS' | 'LIMIT_TRIGGER';
  notes?: string;
}

export interface PendingLimitOrder {
  id: string;
  symbol: string;
  stockName: string;
  side: OrderSide;
  shares: number;
  limitPrice: number;
  createdAt: string;
  strategyTag: StrategyTag;
  stopLossPrice?: number;
  takeProfitPrice?: number;
  status: 'PENDING' | 'EXECUTED' | 'CANCELLED';
}

export interface PaperPortfolio {
  cashBalance: number;
  initialCapital: number;
  positions: PaperPosition[];
  tradeHistory: PaperTradeRecord[];
  pendingOrders: PendingLimitOrder[];
  createdAt: string;
  lastUpdated: string;
}

export interface MarketOverviewResponse {
  indices: MarketIndex[];
  sectors: SectorPerformance[];
  topGainers: StockSummary[];
  topLosers: StockSummary[];
  highVolume: StockSummary[];
  mostActive?: StockSummary[];
}

