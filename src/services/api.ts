import {
  StockSummary,
  PricePoint,
  StockPredictionResult,
  ModelMetrics,
  BacktestConfig,
  BacktestResult,
  SentimentData,
  SectorPerformance,
  MarketIndex,
  FearAndGreedData,
  AIReport,
  ModelType,
  PredictionHorizon,
} from '../types/stock';

export const api = {
  // Stock catalog and search
  async searchStocks(query: string = ''): Promise<StockSummary[]> {
    const res = await fetch(`/api/stocks/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Failed to search stocks');
    return res.json();
  },

  // Stock overview
  async getStockOverview(symbol: string): Promise<StockSummary> {
    const res = await fetch(`/api/stocks/${symbol}/overview`);
    if (!res.ok) throw new Error(`Failed to load stock overview for ${symbol}`);
    return res.json();
  },

  // Historical price data
  async getStockHistory(symbol: string, days: number = 365): Promise<PricePoint[]> {
    const res = await fetch(`/api/stocks/${symbol}/history?days=${days}`);
    if (!res.ok) throw new Error(`Failed to load history for ${symbol}`);
    return res.json();
  },

  // Sentiment data
  async getStockSentiment(symbol: string): Promise<SentimentData> {
    const res = await fetch(`/api/stocks/${symbol}/sentiment`);
    if (!res.ok) throw new Error(`Failed to load sentiment for ${symbol}`);
    return res.json();
  },

  // Market overview
  async getMarketOverview(): Promise<{
    indices: MarketIndex[];
    sectors: SectorPerformance[];
    topGainers: StockSummary[];
    topLosers: StockSummary[];
    highVolume: StockSummary[];
  }> {
    const res = await fetch('/api/market/overview');
    if (!res.ok) throw new Error('Failed to load market overview');
    return res.json();
  },

  // Fear & Greed Index from external API
  async getFearAndGreedIndex(forceRefresh: boolean = false): Promise<FearAndGreedData> {
    const res = await fetch(`/api/market/fear-and-greed${forceRefresh ? '?fresh=true' : ''}`);
    if (!res.ok) throw new Error('Failed to load Fear & Greed index');
    return res.json();
  },

  // Generate Prediction
  async getPrediction(
    symbol: string,
    model: ModelType = 'xgboost',
    horizon: PredictionHorizon = '30D'
  ): Promise<StockPredictionResult> {
    const res = await fetch('/api/predictions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, model, horizon }),
    });
    if (!res.ok) throw new Error('Failed to run AI prediction');
    return res.json();
  },

  // Model metrics
  async getModelMetrics(modelId: ModelType, symbol: string = 'NVDA'): Promise<ModelMetrics> {
    const res = await fetch(`/api/models/${modelId}/metrics?symbol=${symbol}`);
    if (!res.ok) throw new Error(`Failed to load metrics for model ${modelId}`);
    return res.json();
  },

  // Compare all models
  async compareModels(symbol: string = 'NVDA'): Promise<ModelMetrics[]> {
    const res = await fetch(`/api/models/compare?symbol=${symbol}`);
    if (!res.ok) throw new Error('Failed to compare models');
    return res.json();
  },

  // Run backtesting
  async runBacktest(config: BacktestConfig): Promise<BacktestResult> {
    const res = await fetch('/api/backtest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Failed to execute backtest');
    return res.json();
  },

  // Stock comparison
  async compareStocks(symbols: string[]): Promise<{
    stocks: StockSummary[];
    historyData: { symbol: string; history: PricePoint[] }[];
    correlationMatrix: Record<string, Record<string, number>>;
  }> {
    const res = await fetch('/api/stocks/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbols }),
    });
    if (!res.ok) throw new Error('Failed to compare stocks');
    return res.json();
  },

  // Generate AI Report
  async generateReport(
    symbol: string,
    model: ModelType = 'xgboost',
    horizon: PredictionHorizon = '30D'
  ): Promise<AIReport> {
    const res = await fetch('/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, model, horizon }),
    });
    if (!res.ok) throw new Error('Failed to generate AI report');
    return res.json();
  },

  // Chat with NEXORA Analyst
  async chatWithAnalyst(
    prompt: string,
    symbol: string = 'NVDA',
    useSearchGrounding: boolean = false
  ): Promise<{ text: string; sources?: { title: string; url: string }[] }> {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, symbol, useSearchGrounding }),
    });
    if (!res.ok) throw new Error('Failed to chat with AI analyst');
    return res.json();
  },

  // Explain Chart
  async explainChart(
    symbol: string,
    chartType: string = 'candlestick',
    timeframe: string = '3M'
  ): Promise<{ text: string; sources?: { title: string; url: string }[] }> {
    const res = await fetch('/api/ai/explain-chart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, chartType, timeframe }),
    });
    if (!res.ok) throw new Error('Failed to explain chart');
    return res.json();
  },
};
