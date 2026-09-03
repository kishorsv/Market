import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  STOCKS_CATALOG,
  getStockHistory,
  getStockSentiment,
  MARKET_INDICES,
  SECTOR_PERFORMANCE,
} from './server/stockData';
import {
  generateStockPrediction,
  getModelMetrics,
  runBacktest,
} from './server/mlEngine';
import {
  askGeminiAnalyst,
  generateFullStockReport,
} from './server/geminiService';
import { ModelType, PredictionHorizon, BacktestConfig } from './src/types/stock';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // 1. Stock Search & Catalog
  app.get('/api/stocks/search', (req, res) => {
    const query = ((req.query.q as string) || '').toLowerCase().trim();
    if (!query) {
      return res.json(STOCKS_CATALOG);
    }
    const results = STOCKS_CATALOG.filter(
      (s) =>
        s.symbol.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.sector.toLowerCase().includes(query) ||
        s.industry.toLowerCase().includes(query)
    );
    res.json(results);
  });

  // 2. Stock Overview
  app.get('/api/stocks/:symbol/overview', (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol);
    if (!stock) {
      return res.status(404).json({ error: `Stock symbol ${symbol} not found.` });
    }
    res.json(stock);
  });

  // 3. Historical Price Data & Technical Indicators
  app.get('/api/stocks/:symbol/history', (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    const days = parseInt((req.query.days as string) || '365', 10);
    const history = getStockHistory(symbol, Math.min(1825, Math.max(30, days)));
    res.json(history);
  });

  // 4. Stock Sentiment Data
  app.get('/api/stocks/:symbol/sentiment', (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    const sentiment = getStockSentiment(symbol);
    res.json(sentiment);
  });

  // 5. Market Overview: Indices & Sectors
  app.get('/api/market/overview', (req, res) => {
    res.json({
      indices: MARKET_INDICES,
      sectors: SECTOR_PERFORMANCE,
      topGainers: STOCKS_CATALOG.filter((s) => s.changePercent > 0).sort((a, b) => b.changePercent - a.changePercent).slice(0, 5),
      topLosers: STOCKS_CATALOG.filter((s) => s.changePercent < 0).sort((a, b) => a.changePercent - b.changePercent).slice(0, 5),
      highVolume: [...STOCKS_CATALOG].sort((a, b) => b.volume - a.volume).slice(0, 5),
    });
  });

  // 6. Run AI Predictions
  app.post('/api/predictions', (req, res) => {
    try {
      const { symbol = 'NVDA', model = 'xgboost', horizon = '30D' } = req.body;
      const prediction = generateStockPrediction(symbol, model as ModelType, horizon as PredictionHorizon);
      res.json(prediction);
    } catch (error: any) {
      console.error('Prediction error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate prediction' });
    }
  });

  // 7. Model Performance Metrics
  app.get('/api/models/:modelId/metrics', (req, res) => {
    const modelId = req.params.modelId as ModelType;
    const symbol = (req.query.symbol as string) || 'NVDA';
    const metrics = getModelMetrics(modelId, symbol);
    res.json(metrics);
  });

  // 8. Model Arena & Comparison
  app.get('/api/models/compare', (req, res) => {
    const symbol = (req.query.symbol as string) || 'NVDA';
    const modelTypes: ModelType[] = ['baseline', 'linear_regression', 'random_forest', 'xgboost', 'lstm'];
    const comparison = modelTypes.map((m) => getModelMetrics(m, symbol));
    res.json(comparison);
  });

  // 9. Backtesting Lab Simulation
  app.post('/api/backtest', (req, res) => {
    try {
      const config: BacktestConfig = req.body;
      const result = runBacktest(config);
      res.json(result);
    } catch (error: any) {
      console.error('Backtest error:', error);
      res.status(500).json({ error: error.message || 'Backtesting execution failed' });
    }
  });

  // 10. Multi-stock Comparison & Correlation
  app.post('/api/stocks/compare', (req, res) => {
    const { symbols = ['NVDA', 'AAPL', 'MSFT'] } = req.body;
    const stockSummaries = symbols
      .map((sym: string) => STOCKS_CATALOG.find((s) => s.symbol === sym.toUpperCase()))
      .filter(Boolean);

    const historyData = symbols.map((sym: string) => ({
      symbol: sym.toUpperCase(),
      history: getStockHistory(sym, 180),
    }));

    // Calculate correlation matrix
    const correlationMatrix: Record<string, Record<string, number>> = {};
    for (const s1 of symbols) {
      const sym1 = s1.toUpperCase();
      correlationMatrix[sym1] = {};
      const h1 = getStockHistory(sym1, 100);
      const ret1 = h1.slice(1).map((bar, idx) => (bar.close - h1[idx].close) / h1[idx].close);

      for (const s2 of symbols) {
        const sym2 = s2.toUpperCase();
        if (sym1 === sym2) {
          correlationMatrix[sym1][sym2] = 1.0;
          continue;
        }
        const h2 = getStockHistory(sym2, 100);
        const ret2 = h2.slice(1).map((bar, idx) => (bar.close - h2[idx].close) / h2[idx].close);

        const n = Math.min(ret1.length, ret2.length);
        const mean1 = ret1.slice(0, n).reduce((a, b) => a + b, 0) / n;
        const mean2 = ret2.slice(0, n).reduce((a, b) => a + b, 0) / n;

        let num = 0;
        let den1 = 0;
        let den2 = 0;
        for (let k = 0; k < n; k++) {
          const d1 = ret1[k] - mean1;
          const d2 = ret2[k] - mean2;
          num += d1 * d2;
          den1 += d1 * d1;
          den2 += d2 * d2;
        }
        const r = den1 * den2 > 0 ? num / Math.sqrt(den1 * den2) : 0;
        correlationMatrix[sym1][sym2] = Number(r.toFixed(2));
      }
    }

    res.json({
      stocks: stockSummaries,
      historyData,
      correlationMatrix,
    });
  });

  // 11. Generate Full AI Stock Report
  app.post('/api/reports/generate', async (req, res) => {
    try {
      const { symbol = 'NVDA', model = 'xgboost', horizon = '30D' } = req.body;
      const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol.toUpperCase()) || STOCKS_CATALOG[0];
      const prediction = generateStockPrediction(symbol, model as ModelType, horizon as PredictionHorizon);
      const history = getStockHistory(symbol, 90);
      const report = await generateFullStockReport(stock, prediction, history);
      res.json(report);
    } catch (error: any) {
      console.error('Report generation error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate report' });
    }
  });

  // 12. NEXORA AI Analyst Chat
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { prompt, symbol = 'NVDA', useSearchGrounding = false } = req.body;
      const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol.toUpperCase()) || STOCKS_CATALOG[0];
      const prediction = generateStockPrediction(symbol, 'xgboost', '30D');
      const recentPrices = getStockHistory(symbol, 30);

      const response = await askGeminiAnalyst(
        prompt,
        {
          summary: stock,
          prediction,
          recentPrices,
        },
        useSearchGrounding
      );

      res.json(response);
    } catch (error: any) {
      console.error('Chat error:', error);
      res.status(500).json({ error: error.message || 'Chat generation failed' });
    }
  });

  // 13. Explain Chart Pattern Diagnostics
  app.post('/api/ai/explain-chart', async (req, res) => {
    try {
      const { symbol = 'NVDA', chartType = 'candlestick', timeframe = '3M' } = req.body;
      const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol.toUpperCase()) || STOCKS_CATALOG[0];
      const prediction = generateStockPrediction(symbol, 'xgboost', '30D');
      const history = getStockHistory(symbol, 90);

      const prompt = `Analyze the current ${chartType} chart for ${stock.name} (${stock.symbol}) on the ${timeframe} timeframe.
Provide concise insights on:
1. Support and Resistance zones
2. Moving average alignment (SMA20/50/200)
3. Momentum oscillator state (RSI & MACD)
4. Key institutional inflection points to watch`;

      const response = await askGeminiAnalyst(prompt, {
        summary: stock,
        prediction,
        recentPrices: history,
      });

      res.json(response);
    } catch (error: any) {
      console.error('Explain chart error:', error);
      res.status(500).json({ error: error.message || 'Failed to analyze chart' });
    }
  });

  // Vite middleware for development vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[NEXORA AI] Full-stack server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
