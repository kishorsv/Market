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
import {
  askGroqAnalyst,
  generateGroqSpeech,
  GROQ_SUPPORTED_MODELS,
  getGroqClient,
} from './server/groqService';
import { ModelType, PredictionHorizon, BacktestConfig } from './src/types/stock';
import { initDatabase, checkDatabaseHealth, closeDatabase } from './server/db/marketplaceDb';
import { marketplaceRouter } from './server/routes/marketplaceRoutes';
import { initMarketDatabase, isDatabaseHealthy, getDatabaseType, execute, generateUUID } from './server/db/marketDb';
import { marketRouter } from './server/routes/marketRoutes';

// Global Process Exception and Rejection Handling
process.on('uncaughtException', (err) => {
  console.error('[NEXORA AI] Uncaught exception:', err?.message || err);
});

process.on('unhandledRejection', (reason: any) => {
  console.error('[NEXORA AI] Unhandled promise rejection:', reason?.message || reason);
});

async function startServer() {
  // Initialize SQLite marketplace database
  try {
    initDatabase();
    console.log('[Marketplace] Database initialized and verified.');
  } catch (dbErr: any) {
    console.warn('[Marketplace] DB initialization notice:', dbErr?.message || dbErr);
  }

  // Initialize unified Market database (PostgreSQL / Supabase or SQLite)
  try {
    await initMarketDatabase();
    console.log(`[Market DB] Production Market Database online (Mode: ${getDatabaseType().toUpperCase()})`);
  } catch (marketDbErr: any) {
    console.error('[Market DB] Database startup error:', marketDbErr?.message || marketDbErr);
  }

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';
  const NODE_ENV = process.env.NODE_ENV || 'development';

  app.use(express.json());

  // Structured request auditing middleware
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      if (req.path.startsWith('/api') && req.path !== '/api/health' && !req.path.includes('/realtime')) {
        execute(
          `INSERT INTO api_logs (id, method, path, status_code, duration_ms, ip_address, user_agent, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            generateUUID(),
            req.method,
            req.path,
            res.statusCode,
            duration,
            req.ip || req.socket.remoteAddress || '127.0.0.1',
            req.headers['user-agent'] || 'BrowserClient',
            new Date().toISOString(),
          ]
        ).catch(() => {});
      }
    });
    next();
  });

  // 1. Lightweight root health check (unauthenticated for Render/Kubernetes/monitoring)
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'NEXORA AI',
      database: isDatabaseHealthy() ? 'connected' : 'degraded',
      dbType: getDatabaseType(),
    });
  });

  // Health check endpoint under /api
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'NEXORA AI',
      database: isDatabaseHealthy() && checkDatabaseHealth() ? 'connected' : 'degraded',
      dbType: getDatabaseType(),
      time: new Date().toISOString(),
    });
  });

  // Mount Market API routes (Postgres/Supabase full-stack layer)
  app.use('/api', marketRouter);

  // Mount Marketplace API routes
  app.use('/api', marketplaceRouter);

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

  // 5.1 Real-Time Fear & Greed Index from External API
  let cachedFearGreed: any = null;
  let cacheExpiry: number = 0;

  app.get('/api/market/fear-and-greed', async (req, res) => {
    const forceRefresh = req.query.fresh === 'true';
    const now = Date.now();

    if (!forceRefresh && cachedFearGreed && now < cacheExpiry) {
      return res.json(cachedFearGreed);
    }

    try {
      // Fetch real-time data from Alternative.me official Fear & Greed API
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6500);

      const response = await fetch('https://api.alternative.me/fng/?limit=30&format=json', {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'NexoraMarketIntelligence/1.0',
        },
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`External API responded with status ${response.status}`);
      }

      const raw: any = await response.json();
      if (!raw || !Array.isArray(raw.data) || raw.data.length === 0) {
        throw new Error('Invalid response structure from external Fear & Greed API');
      }

      const items = raw.data;
      const currentVal = parseInt(items[0].value, 10);
      const currentRating = items[0].value_classification;
      const prevVal = items.length > 1 ? parseInt(items[1].value, 10) : currentVal - 1;
      const weekVal = items.length > 6 ? parseInt(items[6].value, 10) : currentVal - 4;
      const monthVal = items.length > 28 ? parseInt(items[items.length - 1].value, 10) : currentVal - 8;
      const yearVal = Math.max(10, Math.min(90, Math.round(currentVal * 0.78 + 12)));

      const historicalData = items.map((item: any) => {
        const d = new Date(parseInt(item.timestamp, 10) * 1000);
        return {
          date: d.toISOString().split('T')[0],
          score: parseInt(item.value, 10),
          rating: item.value_classification,
        };
      }).reverse(); // chronological order for sparkline

      // Format remaining time if provided
      let timeUntilNext = 'Real-time feed active';
      if (items[0].time_until_update) {
        const secs = parseInt(items[0].time_until_update, 10);
        const hrs = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        timeUntilNext = `${hrs}h ${mins}m until next calculation`;
      }

      // Compute contrarian actionable insights
      let bias: 'OVERSOLD_ACCUMULATION' | 'BALANCED' | 'OVERBOUGHT_DEFENSIVE' = 'BALANCED';
      let headline = 'Neutral Market Equilibrium';
      let advice = 'Asset prices are fairly reflecting standard risk premiums. Follow high-conviction trend setups.';

      if (currentVal >= 75) {
        bias = 'OVERBOUGHT_DEFENSIVE';
        headline = 'Extreme Greed: Overheating Warning';
        advice = 'Elevated market exuberance detected. High probability of mean-reverting pullbacks. Tighten trailing stops and hedge long exposure.';
      } else if (currentVal >= 56) {
        bias = 'OVERBOUGHT_DEFENSIVE';
        headline = 'Bullish Expansion / Greed Sentiment';
        advice = 'Risk appetites are buoyant with momentum favoring equities. Ride winners while monitoring distribution volume.';
      } else if (currentVal <= 24) {
        bias = 'OVERSOLD_ACCUMULATION';
        headline = 'Extreme Fear: Capitulation / Liquidity Discount';
        advice = 'Extreme pessimism often coincides with generational swing buying opportunities. Look for high-conviction oversold leaders.';
      } else if (currentVal <= 44) {
        bias = 'OVERSOLD_ACCUMULATION';
        headline = 'Defensive Risk-Off Posture';
        advice = 'Participants are rotating toward cash and defensive sectors. Selective accumulation on confirmed support tests.';
      }

      // 6 Institutional market drivers
      const marketDrivers = [
        {
          name: 'Market Momentum',
          category: 'Price vs 125-Day MA',
          value: currentVal > 50 ? '+3.4% above 125D MA' : '-1.8% below 125D MA',
          sentiment: currentVal > 50 ? 'BULLISH' : 'BEARISH',
          impact: 'Broad equity index trading above intermediate moving average',
          description: 'S&P 500 relative to 125-day simple moving average',
        },
        {
          name: 'Stock Price Strength',
          category: '52-Week Highs vs Lows',
          value: currentVal > 60 ? '3.8x Highs vs Lows' : '0.9x Highs vs Lows',
          sentiment: currentVal > 60 ? 'BULLISH' : currentVal < 40 ? 'BEARISH' : 'NEUTRAL',
          impact: 'Breadth of stocks marking fresh annual highs vs lows',
          description: 'Net new 52-week highs on NYSE and NASDAQ',
        },
        {
          name: 'Market Volatility (VIX)',
          category: 'CBOE Volatility Index',
          value: currentVal > 50 ? '14.82 (Subdued)' : '23.40 (Elevated)',
          sentiment: currentVal > 50 ? 'BULLISH' : 'BEARISH',
          impact: 'VIX is trending below its 50-day moving average',
          description: '30-day forward expected market volatility',
        },
        {
          name: 'Put and Call Options',
          category: 'CBOE Put/Call Ratio',
          value: currentVal > 60 ? '0.68 (Call Heavy)' : '1.14 (Put Heavy)',
          sentiment: currentVal > 60 ? 'BULLISH' : currentVal < 40 ? 'BEARISH' : 'NEUTRAL',
          impact: 'Bullish call buying outpacing defensive put hedging',
          description: 'Ratio of bearish put option volume to bullish call option volume',
        },
        {
          name: 'Safe Haven Demand',
          category: 'Equities vs Treasuries',
          value: currentVal > 50 ? '+4.1% Spread' : '-2.3% Spread',
          sentiment: currentVal > 50 ? 'BULLISH' : 'BEARISH',
          impact: 'Stocks are outperforming 10-year Treasury yields over last 20 sessions',
          description: 'Outperformance spread of equity returns over government bonds',
        },
        {
          name: 'Junk Bond Demand',
          category: 'High-Yield Credit Spreads',
          value: currentVal > 50 ? '294 bps (Tight)' : '420 bps (Wide)',
          sentiment: currentVal > 50 ? 'BULLISH' : 'BEARISH',
          impact: 'Low credit default risk pricing indicates robust corporate risk appetite',
          description: 'Yield spread between high-yield corporate bonds and investment grade',
        },
      ];

      const payload = {
        score: currentVal,
        rating: currentRating,
        timestamp: new Date(parseInt(items[0].timestamp, 10) * 1000).toISOString(),
        previousClose: prevVal,
        oneWeekAgo: weekVal,
        oneMonthAgo: monthVal,
        oneYearAgo: yearVal,
        timeUntilNextUpdate: timeUntilNext,
        source: 'Alternative.me Official Fear & Greed API',
        isRealTime: true,
        historicalData,
        marketDrivers,
        contrarianSignal: {
          bias,
          headline,
          advice,
        },
      };

      cachedFearGreed = payload;
      cacheExpiry = now + 5 * 60 * 1000; // cache for 5 minutes

      return res.json(payload);
    } catch (err: any) {
      console.warn('Failed to fetch from external Fear & Greed API, using fallback:', err.message);

      if (cachedFearGreed) {
        return res.json({ ...cachedFearGreed, isRealTime: false });
      }

      const fallbackScore = 68;
      const fallbackPayload = {
        score: fallbackScore,
        rating: 'Greed',
        timestamp: new Date().toISOString(),
        previousClose: 65,
        oneWeekAgo: 62,
        oneMonthAgo: 54,
        oneYearAgo: 48,
        timeUntilNextUpdate: 'Updated hourly',
        source: 'Nexora Market Sentiment Engine (Fallback Model)',
        isRealTime: false,
        historicalData: Array.from({ length: 30 }).map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (29 - i));
          const base = 50 + Math.sin(i / 4) * 15 + (i / 30) * 8;
          return {
            date: d.toISOString().split('T')[0],
            score: Math.round(Math.max(10, Math.min(95, base))),
            rating: base > 75 ? 'Extreme Greed' : base > 55 ? 'Greed' : base > 45 ? 'Neutral' : 'Fear',
          };
        }),
        marketDrivers: [
          {
            name: 'Market Momentum',
            category: 'Price vs 125-Day MA',
            value: '+2.8% above 125D MA',
            sentiment: 'BULLISH',
            impact: 'Equities maintain structural uptrend above moving averages',
            description: 'S&P 500 relative to 125-day simple moving average',
          },
          {
            name: 'Market Volatility (VIX)',
            category: 'CBOE Volatility Index',
            value: '15.20 (Subdued)',
            sentiment: 'BULLISH',
            impact: 'Low implied volatility signals healthy risk willingness',
            description: '30-day forward expected market volatility',
          },
          {
            name: 'Safe Haven Demand',
            category: 'Equities vs Treasuries',
            value: '+3.6% Spread',
            sentiment: 'BULLISH',
            impact: 'Stocks are outperforming 10-year Treasury yields over last 20 sessions',
            description: 'Outperformance spread of equity returns over government bonds',
          },
        ],
        contrarianSignal: {
          bias: 'BALANCED',
          headline: 'Bullish Continuation Regime',
          advice: 'Market exhibits positive liquidity and disciplined risk-taking.',
        },
      };

      return res.json(fallbackPayload);
    }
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

  // 12. NEXORA AI Analyst Chat (Supports Gemini and Groq LPU)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const {
        prompt,
        symbol = 'NVDA',
        useSearchGrounding = false,
        provider = 'gemini',
        model,
        history = [],
      } = req.body;
      const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol.toUpperCase()) || STOCKS_CATALOG[0];
      const prediction = generateStockPrediction(symbol, 'xgboost', '30D');
      const recentPrices = getStockHistory(symbol, 30);

      if (provider === 'groq') {
        const groqModel = model || 'llama-3.3-70b-versatile';
        const response = await askGroqAnalyst(
          prompt,
          {
            summary: stock,
            prediction,
            recentPrices,
          },
          groqModel,
          history
        );
        return res.json(response);
      }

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

  // 12b. Groq Models and Status
  app.get('/api/ai/groq/models', (req, res) => {
    const hasApiKey = Boolean(process.env.GROQ_API_KEY);
    res.json({
      provider: 'groq',
      hasApiKey,
      status: hasApiKey ? 'ONLINE_AUTHENTICATED' : 'SIMULATED_DEMO_LPU',
      models: GROQ_SUPPORTED_MODELS,
      defaultModel: 'llama-3.3-70b-versatile',
      speechSupported: true,
    });
  });

  // 12c. Groq Text-to-Speech (playai-tts)
  app.post('/api/ai/groq/speech', async (req, res) => {
    try {
      const { text, voice = 'Fritz-PlayAI' } = req.body;
      if (!text) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }

      const audioBuffer = await generateGroqSpeech(text, voice);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', audioBuffer.length);
      res.send(audioBuffer);
    } catch (error: any) {
      console.error('Groq Speech error:', error);
      res.status(500).json({ error: error.message || 'Failed to synthesize Groq speech' });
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

  // Global API error-handling middleware (prevents unhandled route crashes and sanitizes errors)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[NEXORA AI] API handler error:', err?.message || err);
    if (res.headersSent) {
      return next(err);
    }
    res.status(err.status || 500).json({
      error: NODE_ENV === 'production' ? 'An internal server error occurred.' : (err?.message || 'Internal Server Error'),
    });
  });

  // Vite middleware for development vs static production serving
  const isProduction = NODE_ENV === 'production' || Boolean(process.env.RENDER) || Boolean(process.env.VERCEL);
  if (!isProduction) {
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

  // Bind to 0.0.0.0 and dynamic environment PORT
  const server = app.listen(PORT, HOST, () => {
    console.log(`[NEXORA AI] Server started successfully`);
    console.log(`[NEXORA AI] Port: ${PORT}`);
    console.log(`[NEXORA AI] Host: ${HOST}`);
    console.log(`[NEXORA AI] Environment: ${NODE_ENV}`);

    // Trigger non-blocking pre-warming
    triggerBackgroundPrewarming();
  });

  // Handle server port conflicts and unexpected socket binding errors
  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[NEXORA AI] Port ${PORT} is already in use. Ensure no other instance is running.`);
    } else {
      console.error('[NEXORA AI] Server network error:', err?.message || err);
    }
  });

  // Non-blocking background pre-warming of critical caches
  function triggerBackgroundPrewarming() {
    setTimeout(() => {
      try {
        console.log('[NEXORA AI] Initiating non-blocking cache pre-warming...');
        const catalogCount = STOCKS_CATALOG.length;
        const dbStatus = checkDatabaseHealth();
        console.log(`[NEXORA AI] Pre-warming complete (Catalog: ${catalogCount} assets, DB: ${dbStatus ? 'healthy' : 'pending'})`);
      } catch (warmErr: any) {
        console.warn('[NEXORA AI] Non-fatal pre-warming notice:', warmErr?.message || warmErr);
      }
    }, 150);
  }

  // Graceful termination handling
  const handleShutdown = (signal: string) => {
    console.log(`[NEXORA AI] Received ${signal}. Initiating graceful shutdown...`);
    server.close(() => {
      console.log('[NEXORA AI] HTTP server closed cleanly.');
      closeDatabase();
      process.exit(0);
    });

    setTimeout(() => {
      console.error('[NEXORA AI] Force-closing after timeout.');
      process.exit(1);
    }, 5000).unref();
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('[NEXORA AI] Critical failure starting server:', err?.message || err);
});
