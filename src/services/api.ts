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
    const res = await fetch(`/api/stocks/${encodeURIComponent(symbol)}/overview`);
    if (!res.ok) throw new Error(`Failed to load stock overview for ${symbol}`);
    return res.json();
  },

  // Historical price data
  async getStockHistory(symbol: string, days: number = 365): Promise<PricePoint[]> {
    const res = await fetch(`/api/stocks/${encodeURIComponent(symbol)}/history?days=${days}`);
    if (!res.ok) throw new Error(`Failed to load history for ${symbol}`);
    return res.json();
  },

  // Sentiment data
  async getStockSentiment(symbol: string): Promise<SentimentData> {
    const res = await fetch(`/api/stocks/${encodeURIComponent(symbol)}/sentiment`);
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

  // Chat with NEXORA Analyst (supports Gemini & Groq LPU)
  async chatWithAnalyst(
    prompt: string,
    symbol: string = 'NVDA',
    useSearchGrounding: boolean = false,
    options?: {
      provider?: 'gemini' | 'groq';
      model?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    }
  ): Promise<{
    text: string;
    sources?: { title: string; url: string }[];
    provider?: 'gemini' | 'groq';
    model?: string;
    tokensPerSec?: number;
    completionTime?: number;
    totalTime?: number;
    isSimulated?: boolean;
  }> {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        symbol,
        useSearchGrounding,
        provider: options?.provider || 'gemini',
        model: options?.model,
        history: options?.history,
      }),
    });
    if (!res.ok) throw new Error('Failed to chat with AI analyst');
    return res.json();
  },

  // Groq Models and Status
  async getGroqStatus(): Promise<{
    provider: string;
    hasApiKey: boolean;
    status: string;
    models: Array<{
      id: string;
      name: string;
      badge: string;
      speed: string;
      contextWindow: string;
      description: string;
    }>;
    defaultModel: string;
    speechSupported: boolean;
  }> {
    const res = await fetch('/api/ai/groq/models');
    if (!res.ok) throw new Error('Failed to fetch Groq status');
    return res.json();
  },

  // Groq Speech Synthesis (TTS)
  async synthesizeGroqSpeech(text: string, voice: string = 'Fritz-PlayAI'): Promise<Blob> {
    const res = await fetch('/api/ai/groq/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
    });
    if (!res.ok) throw new Error('Failed to synthesize speech with Groq');
    return res.blob();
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

  // --- FULL-STACK PRODUCTION BACKEND & DATABASE ENDPOINTS ---

  // Live Normalized Quote
  async getLiveQuote(symbol: string) {
    const res = await fetch(`/api/market/quote?symbol=${encodeURIComponent(symbol)}`);
    if (!res.ok) throw new Error(`Failed to fetch quote for ${symbol}`);
    return res.json();
  },

  // Market Movers
  async getMarketMovers() {
    const res = await fetch('/api/market/movers');
    if (!res.ok) throw new Error('Failed to fetch market movers');
    return res.json();
  },

  // Market News
  async getMarketNews(category: string = 'general', symbol?: string) {
    const url = symbol ? `/api/market/news?category=${category}&symbol=${symbol}` : `/api/market/news?category=${category}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch market news');
    return res.json();
  },

  // Provider & Circuit Breaker Status
  async getProviderStatus() {
    const res = await fetch('/api/market/provider-status');
    if (!res.ok) throw new Error('Failed to fetch provider status');
    return res.json();
  },

  // Database Watchlists
  async getWatchlists() {
    const res = await fetch('/api/watchlists');
    if (!res.ok) throw new Error('Failed to fetch watchlists');
    return res.json();
  },

  async createWatchlist(name: string, description?: string) {
    const res = await fetch('/api/watchlists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });
    if (!res.ok) throw new Error('Failed to create watchlist');
    return res.json();
  },

  async addWatchlistItem(watchlistId: string, symbol: string, notes?: string, targetPrice?: number) {
    const res = await fetch(`/api/watchlists/${watchlistId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, notes, targetPrice }),
    });
    if (!res.ok) throw new Error('Failed to add item to watchlist');
    return res.json();
  },

  async removeWatchlistItem(watchlistId: string, assetIdOrSymbol: string) {
    const res = await fetch(`/api/watchlists/${watchlistId}/items/${assetIdOrSymbol}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to remove watchlist item');
    return res.json();
  },

  // Database Portfolios & Transactions
  async getPortfolios() {
    const res = await fetch('/api/portfolios');
    if (!res.ok) throw new Error('Failed to fetch portfolios');
    return res.json();
  },

  async executeTransaction(portfolioId: string, data: { symbol: string; type: 'BUY' | 'SELL'; shares: number; pricePerShare?: number; fee?: number; notes?: string }) {
    const res = await fetch(`/api/portfolios/${portfolioId}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to execute transaction');
    }
    return res.json();
  },

  // Database Alerts
  async getAlerts() {
    const res = await fetch('/api/alerts');
    if (!res.ok) throw new Error('Failed to fetch alerts');
    return res.json();
  },

  async createAlert(data: { symbol: string; conditionType: string; threshold: number; notes?: string }) {
    const res = await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create alert');
    return res.json();
  },

  async toggleAlert(alertId: string, isActive: boolean) {
    const res = await fetch(`/api/alerts/${alertId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    });
    if (!res.ok) throw new Error('Failed to update alert');
    return res.json();
  },

  async deleteAlert(alertId: string) {
    const res = await fetch(`/api/alerts/${alertId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete alert');
    return res.json();
  },

  // Database Notifications
  async getNotifications() {
    const res = await fetch('/api/notifications');
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  },

  async markNotificationRead(id: string) {
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to mark notification as read');
    return res.json();
  },

  async markAllNotificationsRead() {
    const res = await fetch('/api/notifications/read-all', {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to mark all notifications as read');
    return res.json();
  },

  // Database User Profile & Auth
  async getProfile() {
    const res = await fetch('/api/user/profile');
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  },

  async updateProfile(data: { fullName?: string; bio?: string; experienceLevel?: string; defaultCurrency?: string; riskTolerance?: string }) {
    const res = await fetch('/api/user/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },
};
