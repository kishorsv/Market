import { PricePoint, StockSummary, SentimentData, SectorPerformance, MarketIndex } from '../src/types/stock';

// Technical analysis calculation helpers
export function calculateSMA(data: number[], period: number): (number | undefined)[] {
  const result: (number | undefined)[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(undefined);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0);
      result.push(Number((sum / period).toFixed(2)));
    }
  }
  return result;
}

export function calculateEMA(data: number[], period: number): (number | undefined)[] {
  const result: (number | undefined)[] = [];
  const k = 2 / (period + 1);
  let prevEMA: number | undefined = undefined;

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(undefined);
    } else if (i === period - 1) {
      const sum = data.slice(0, period).reduce((acc, val) => acc + val, 0);
      prevEMA = sum / period;
      result.push(Number(prevEMA.toFixed(2)));
    } else {
      prevEMA = data[i] * k + (prevEMA as number) * (1 - k);
      result.push(Number(prevEMA.toFixed(2)));
    }
  }
  return result;
}

export function calculateRSI(closes: number[], period: number = 14): (number | undefined)[] {
  const result: (number | undefined)[] = [];
  let gains: number[] = [];
  let losses: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      result.push(undefined);
      continue;
    }
    const diff = closes[i] - closes[i - 1];
    gains.push(diff > 0 ? diff : 0);
    losses.push(diff < 0 ? Math.abs(diff) : 0);

    if (i < period) {
      result.push(undefined);
    } else if (i === period) {
      let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
      let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;
      let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      let rsi = 100 - (100 / (1 + rs));
      result.push(Number(rsi.toFixed(2)));
    } else {
      const prevRSI = result[i - 1];
      let avgGain = (gains[i - 1] + (gains.slice(i - period, i).reduce((a, b) => a + b, 0) - gains[i - period])) / period;
      let avgLoss = (losses[i - 1] + (losses.slice(i - period, i).reduce((a, b) => a + b, 0) - losses[i - period])) / period;
      let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      let rsi = 100 - (100 / (1 + rs));
      result.push(Number(Math.min(100, Math.max(0, rsi)).toFixed(2)));
    }
  }
  return result;
}

export function calculateMACD(closes: number[]) {
  const ema12 = calculateEMA(closes, 12);
  const ema26 = calculateEMA(closes, 26);
  const macdLine: (number | undefined)[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (ema12[i] !== undefined && ema26[i] !== undefined) {
      macdLine.push(Number(((ema12[i] as number) - (ema26[i] as number)).toFixed(2)));
    } else {
      macdLine.push(undefined);
    }
  }

  const validMacd = macdLine.filter((x): x is number => x !== undefined);
  const signalEma = calculateEMA(validMacd, 9);
  
  const macdSignal: (number | undefined)[] = [];
  const macdHist: (number | undefined)[] = [];
  let signalIdx = 0;

  for (let i = 0; i < closes.length; i++) {
    if (macdLine[i] === undefined) {
      macdSignal.push(undefined);
      macdHist.push(undefined);
    } else {
      const sig = signalEma[signalIdx++];
      macdSignal.push(sig);
      if (sig !== undefined) {
        macdHist.push(Number(((macdLine[i] as number) - sig).toFixed(2)));
      } else {
        macdHist.push(undefined);
      }
    }
  }

  return { macdLine, macdSignal, macdHist };
}

export function calculateBollingerBands(closes: number[], period: number = 20, multiplier: number = 2) {
  const sma = calculateSMA(closes, period);
  const bbUpper: (number | undefined)[] = [];
  const bbLower: (number | undefined)[] = [];
  const bbMiddle: (number | undefined)[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1 || sma[i] === undefined) {
      bbUpper.push(undefined);
      bbLower.push(undefined);
      bbMiddle.push(undefined);
    } else {
      const slice = closes.slice(i - period + 1, i + 1);
      const mean = sma[i] as number;
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const stdDev = Math.sqrt(variance);
      bbMiddle.push(mean);
      bbUpper.push(Number((mean + multiplier * stdDev).toFixed(2)));
      bbLower.push(Number((mean - multiplier * stdDev).toFixed(2)));
    }
  }

  return { bbUpper, bbMiddle, bbLower };
}

export function calculateATR(highs: number[], lows: number[], closes: number[], period: number = 14): (number | undefined)[] {
  const tr: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      tr.push(highs[i] - lows[i]);
    } else {
      const hl = highs[i] - lows[i];
      const hc = Math.abs(highs[i] - closes[i - 1]);
      const lc = Math.abs(lows[i] - closes[i - 1]);
      tr.push(Math.max(hl, hc, lc));
    }
  }

  const atr: (number | undefined)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      atr.push(undefined);
    } else {
      const slice = tr.slice(i - period + 1, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / period;
      atr.push(Number(avg.toFixed(2)));
    }
  }
  return atr;
}

export function calculateOBV(closes: number[], volumes: number[]): number[] {
  const obv: number[] = [0];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i] > closes[i - 1]) {
      obv.push(obv[i - 1] + volumes[i]);
    } else if (closes[i] < closes[i - 1]) {
      obv.push(obv[i - 1] - volumes[i]);
    } else {
      obv.push(obv[i - 1]);
    }
  }
  return obv;
}

// Deterministic seedable pseudo-random generator
function createSeededRandom(seedStr: string) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// Master Stock Catalog
export const STOCKS_CATALOG: StockSummary[] = [
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    exchange: 'NASDAQ',
    sector: 'Technology',
    industry: 'Semiconductors & AI Hardware',
    country: 'United States',
    currency: 'USD',
    price: 132.85,
    previousClose: 128.40,
    change: 4.45,
    changePercent: 3.47,
    dayHigh: 134.20,
    dayLow: 128.10,
    fiftyTwoWeekHigh: 140.76,
    fiftyTwoWeekLow: 45.60,
    volume: 52400000,
    avgVolume: 48900000,
    marketCap: 3260000000000,
    peRatio: 56.4,
    forwardPE: 38.2,
    eps: 2.35,
    dividendYield: 0.03,
    beta: 1.68,
    revenue: 96300000000,
    profitMargin: 55.6,
    debtToEquity: 0.18,
    freeCashFlow: 39100000000,
    description: 'Pioneer of accelerated computing and GPU architectures powering modern generative AI, datacenter compute clusters, and autonomous robotics.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 88,
      targetPrice30d: 146.50,
      expectedReturn30d: 10.28,
    },
    ytdChangePercent: 138.45,
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    sector: 'Technology',
    industry: 'Consumer Electronics & Services',
    country: 'United States',
    currency: 'USD',
    price: 228.40,
    previousClose: 226.15,
    change: 2.25,
    changePercent: 0.99,
    dayHigh: 229.80,
    dayLow: 225.50,
    fiftyTwoWeekHigh: 237.23,
    fiftyTwoWeekLow: 164.08,
    volume: 42100000,
    avgVolume: 45200000,
    marketCap: 3490000000000,
    peRatio: 34.2,
    forwardPE: 29.8,
    eps: 6.68,
    dividendYield: 0.44,
    beta: 0.92,
    revenue: 385600000000,
    profitMargin: 26.4,
    debtToEquity: 1.45,
    freeCashFlow: 108000000000,
    description: 'Global technology giant designing iPhone, Mac, iPad, Apple Intelligence, wearables, and high-margin recurring ecosystem subscription services.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: 76,
      targetPrice30d: 241.00,
      expectedReturn30d: 5.52,
    },
    ytdChangePercent: 18.90,
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    exchange: 'NASDAQ',
    sector: 'Technology',
    industry: 'Cloud Infrastructure & Enterprise Software',
    country: 'United States',
    currency: 'USD',
    price: 432.10,
    previousClose: 428.50,
    change: 3.60,
    changePercent: 0.84,
    dayHigh: 434.90,
    dayLow: 427.00,
    fiftyTwoWeekHigh: 468.35,
    fiftyTwoWeekLow: 309.45,
    volume: 18900000,
    avgVolume: 21300000,
    marketCap: 3210000000000,
    peRatio: 36.1,
    forwardPE: 30.5,
    eps: 11.96,
    dividendYield: 0.70,
    beta: 1.05,
    revenue: 245100000000,
    profitMargin: 35.8,
    debtToEquity: 0.38,
    freeCashFlow: 74100000000,
    description: 'Leader in enterprise cloud computing (Azure), enterprise software (Office 365), cybersecurity, developer tooling (GitHub), and commercial AI integration.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 82,
      targetPrice30d: 458.00,
      expectedReturn30d: 5.99,
    },
    ytdChangePercent: 19.45,
  },
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'Electric Vehicles & Clean Energy',
    country: 'United States',
    currency: 'USD',
    price: 248.60,
    previousClose: 254.20,
    change: -5.60,
    changePercent: -2.20,
    dayHigh: 256.00,
    dayLow: 246.10,
    fiftyTwoWeekHigh: 271.00,
    fiftyTwoWeekLow: 138.80,
    volume: 78500000,
    avgVolume: 82100000,
    marketCap: 792000000000,
    peRatio: 64.8,
    forwardPE: 58.1,
    eps: 3.84,
    dividendYield: 0.0,
    beta: 2.34,
    revenue: 97800000000,
    profitMargin: 12.1,
    debtToEquity: 0.11,
    freeCashFlow: 14200000000,
    description: 'Electric vehicle innovator developing autonomous driving software (FSD), stationary battery energy storage, and humanoid robotics.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'HIGH',
      score: 54,
      targetPrice30d: 252.00,
      expectedReturn30d: 1.37,
    },
    ytdChangePercent: -11.20,
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com, Inc.',
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'E-Commerce & Cloud Services',
    country: 'United States',
    currency: 'USD',
    price: 188.25,
    previousClose: 185.70,
    change: 2.55,
    changePercent: 1.37,
    dayHigh: 189.90,
    dayLow: 184.80,
    fiftyTwoWeekHigh: 201.20,
    fiftyTwoWeekLow: 118.35,
    volume: 38400000,
    avgVolume: 41200000,
    marketCap: 1960000000000,
    peRatio: 42.6,
    forwardPE: 31.4,
    eps: 4.42,
    dividendYield: 0.0,
    beta: 1.15,
    revenue: 590700000000,
    profitMargin: 7.8,
    debtToEquity: 0.58,
    freeCashFlow: 51400000000,
    description: 'Dominant global e-commerce marketplace, world-leading cloud infrastructure provider (AWS), and digital advertising powerhouse.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 84,
      targetPrice30d: 205.00,
      expectedReturn30d: 8.90,
    },
    ytdChangePercent: 26.80,
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    exchange: 'NASDAQ',
    sector: 'Communication Services',
    industry: 'Internet Content & Search',
    country: 'United States',
    currency: 'USD',
    price: 167.40,
    previousClose: 168.90,
    change: -1.50,
    changePercent: -0.89,
    dayHigh: 169.50,
    dayLow: 166.20,
    fiftyTwoWeekHigh: 191.75,
    fiftyTwoWeekLow: 120.21,
    volume: 24600000,
    avgVolume: 27800000,
    marketCap: 2080000000000,
    peRatio: 23.8,
    forwardPE: 19.5,
    eps: 7.03,
    dividendYield: 0.48,
    beta: 1.08,
    revenue: 328200000000,
    profitMargin: 27.2,
    debtToEquity: 0.10,
    freeCashFlow: 69500000000,
    description: 'Parent holding company of Google Search, YouTube, Google Cloud, Android OS, DeepMind AI research, and autonomous driving unit Waymo.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 79,
      targetPrice30d: 182.00,
      expectedReturn30d: 8.72,
    },
    ytdChangePercent: 21.15,
  },
  {
    symbol: 'META',
    name: 'Meta Platforms, Inc.',
    exchange: 'NASDAQ',
    sector: 'Communication Services',
    industry: 'Social Media & AI Models',
    country: 'United States',
    currency: 'USD',
    price: 524.30,
    previousClose: 512.60,
    change: 11.70,
    changePercent: 2.28,
    dayHigh: 528.00,
    dayLow: 511.00,
    fiftyTwoWeekHigh: 542.80,
    fiftyTwoWeekLow: 279.40,
    volume: 16500000,
    avgVolume: 18200000,
    marketCap: 1330000000000,
    peRatio: 27.3,
    forwardPE: 22.8,
    eps: 19.20,
    dividendYield: 0.38,
    beta: 1.22,
    revenue: 149800000000,
    profitMargin: 34.5,
    debtToEquity: 0.19,
    freeCashFlow: 49200000000,
    description: 'Social networking monolith operating Instagram, WhatsApp, Facebook, open-source Llama AI models, and Reality Labs spatial computing.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 86,
      targetPrice30d: 565.00,
      expectedReturn30d: 7.76,
    },
    ytdChangePercent: 48.70,
  },
  {
    symbol: 'AMD',
    name: 'Advanced Micro Devices, Inc.',
    exchange: 'NASDAQ',
    sector: 'Technology',
    industry: 'Semiconductors',
    country: 'United States',
    currency: 'USD',
    price: 154.60,
    previousClose: 151.20,
    change: 3.40,
    changePercent: 2.25,
    dayHigh: 156.80,
    dayLow: 150.90,
    fiftyTwoWeekHigh: 227.30,
    fiftyTwoWeekLow: 93.12,
    volume: 45600000,
    avgVolume: 49800000,
    marketCap: 250000000000,
    peRatio: 98.4,
    forwardPE: 36.2,
    eps: 1.57,
    dividendYield: 0.0,
    beta: 1.74,
    revenue: 23200000000,
    profitMargin: 8.2,
    debtToEquity: 0.05,
    freeCashFlow: 3800000000,
    description: 'Fabless semiconductor producer developing high-performance EPYC server CPUs, Ryzen desktop processors, and Instinct AI accelerator accelerators.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'MODERATE',
      uncertainty: 'MEDIUM',
      score: 72,
      targetPrice30d: 172.00,
      expectedReturn30d: 11.25,
    },
    ytdChangePercent: 14.20,
  },
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Limited',
    exchange: 'NSE',
    sector: 'Energy & Conglomerate',
    industry: 'Oil, Telecom & Retail',
    country: 'India',
    currency: 'INR',
    price: 2985.50,
    previousClose: 2962.00,
    change: 23.50,
    changePercent: 0.79,
    dayHigh: 3012.00,
    dayLow: 2955.00,
    fiftyTwoWeekHigh: 3217.90,
    fiftyTwoWeekLow: 2221.00,
    volume: 7200000,
    avgVolume: 8100000,
    marketCap: 20200000000000,
    peRatio: 28.5,
    forwardPE: 24.1,
    eps: 104.75,
    dividendYield: 0.35,
    beta: 0.88,
    revenue: 9000000000000,
    profitMargin: 8.9,
    debtToEquity: 0.42,
    freeCashFlow: 450000000000,
    description: 'India’s largest conglomerate with market-leading positions across petrochemical refining, nationwide retail stores, and Jio 5G digital telecommunications.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 80,
      targetPrice30d: 3180.00,
      expectedReturn30d: 6.51,
    },
    ytdChangePercent: 16.80,
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    sector: 'Technology',
    industry: 'IT Services & Consulting',
    country: 'India',
    currency: 'INR',
    price: 4180.20,
    previousClose: 4210.00,
    change: -29.80,
    changePercent: -0.71,
    dayHigh: 4225.00,
    dayLow: 4160.00,
    fiftyTwoWeekHigh: 4592.25,
    fiftyTwoWeekLow: 3311.00,
    volume: 2400000,
    avgVolume: 2800000,
    marketCap: 15100000000000,
    peRatio: 31.8,
    forwardPE: 28.2,
    eps: 131.45,
    dividendYield: 1.25,
    beta: 0.65,
    revenue: 2408930000000,
    profitMargin: 19.3,
    debtToEquity: 0.0,
    freeCashFlow: 440000000000,
    description: 'Premier global information technology consulting and digital enterprise transformation service provider operating in over 50 countries.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: 62,
      targetPrice30d: 4320.00,
      expectedReturn30d: 3.34,
    },
    ytdChangePercent: 11.35,
  },
  {
    symbol: 'INFY',
    name: 'Infosys Limited',
    exchange: 'NSE',
    sector: 'Technology',
    industry: 'Digital Consulting & Cloud Services',
    country: 'India',
    currency: 'INR',
    price: 1875.40,
    previousClose: 1845.00,
    change: 30.40,
    changePercent: 1.65,
    dayHigh: 1890.00,
    dayLow: 1840.00,
    fiftyTwoWeekHigh: 1975.00,
    fiftyTwoWeekLow: 1358.35,
    volume: 5600000,
    avgVolume: 6100000,
    marketCap: 7780000000000,
    peRatio: 29.4,
    forwardPE: 25.6,
    eps: 63.78,
    dividendYield: 1.95,
    beta: 0.78,
    revenue: 1536700000000,
    profitMargin: 17.1,
    debtToEquity: 0.09,
    freeCashFlow: 230000000000,
    description: 'Global leader in next-generation digital services, enterprise generative AI adoption (Topaz suite), and cloud enablement solutions.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 81,
      targetPrice30d: 2020.00,
      expectedReturn30d: 7.71,
    },
    ytdChangePercent: 24.60,
  },
  {
    symbol: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    exchange: 'NYSE Arca',
    sector: 'Index ETF',
    industry: 'Broad Market Equity',
    country: 'United States',
    currency: 'USD',
    price: 562.40,
    previousClose: 559.80,
    change: 2.60,
    changePercent: 0.46,
    dayHigh: 563.80,
    dayLow: 558.90,
    fiftyTwoWeekHigh: 565.16,
    fiftyTwoWeekLow: 409.22,
    volume: 48500000,
    avgVolume: 58000000,
    marketCap: 580000000000,
    peRatio: 26.5,
    forwardPE: 22.1,
    eps: 21.22,
    dividendYield: 1.22,
    beta: 1.0,
    revenue: 0,
    profitMargin: 0,
    debtToEquity: 0,
    freeCashFlow: 0,
    description: 'The world’s most liquid exchange-traded fund tracking the benchmark S&P 500 index of the 500 largest US publicly traded corporations.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 75,
      targetPrice30d: 578.00,
      expectedReturn30d: 2.77,
    },
    ytdChangePercent: 18.75,
  },
];

// In-memory cache for generated time-series historical data
const historyCache = new Map<string, PricePoint[]>();

// Generate high-fidelity multi-year price bars for any symbol
export function getStockHistory(symbol: string, barsCount: number = 365): PricePoint[] {
  const normSymbol = symbol.toUpperCase();
  if (historyCache.has(normSymbol)) {
    return historyCache.get(normSymbol)!;
  }

  const stock = STOCKS_CATALOG.find((s) => s.symbol === normSymbol) || STOCKS_CATALOG[0];
  const rng = createSeededRandom(normSymbol + '_history_v3');

  const history: PricePoint[] = [];
  const now = new Date();
  const currentPrice = stock.price;

  // Generate backwards from today or forward to today
  // Let's create realistic Geometric Brownian Motion with drift + regime shifts
  const trend = stock.aiSignal.direction === 'BULLISH' ? 0.0006 : stock.aiSignal.direction === 'BEARISH' ? -0.0004 : 0.0001;
  const vol = (stock.beta * 0.014) || 0.015;

  let simPrice = currentPrice * 0.72; // Start from ~1.5 years ago lower
  const rawCloses: number[] = [];
  const rawHighs: number[] = [];
  const rawLows: number[] = [];
  const rawOpens: number[] = [];
  const rawVolumes: number[] = [];
  const dates: string[] = [];

  for (let i = barsCount; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    // Skip weekends
    if (d.getDay() === 0 || d.getDay() === 6) continue;

    // Normal shock
    const u1 = rng();
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1 || 0.001)) * Math.cos(2 * Math.PI * u2);

    // Multi-month momentum swings
    const cycle = Math.sin(i / 22) * 0.003 + Math.cos(i / 65) * 0.005;
    const dailyReturn = trend + cycle + vol * z;

    const open = simPrice;
    simPrice = Math.max(1, simPrice * (1 + dailyReturn));
    const close = simPrice;
    const high = Math.max(open, close) * (1 + rng() * vol * 0.9);
    const low = Math.min(open, close) * (1 - rng() * vol * 0.9);

    const baseVol = stock.avgVolume;
    const volNoise = 0.5 + rng() * 1.0 + (Math.abs(dailyReturn) > vol * 1.5 ? 1.2 : 0);
    const volume = Math.round(baseVol * volNoise);

    rawOpens.push(Number(open.toFixed(2)));
    rawHighs.push(Number(high.toFixed(2)));
    rawLows.push(Number(low.toFixed(2)));
    rawCloses.push(Number(close.toFixed(2)));
    rawVolumes.push(volume);
    dates.push(d.toISOString().split('T')[0]);
  }

  // Adjust final price to match current stock price perfectly
  const lastClose = rawCloses[rawCloses.length - 1];
  const scale = currentPrice / (lastClose || 1);
  for (let j = 0; j < rawCloses.length; j++) {
    rawOpens[j] = Number((rawOpens[j] * scale).toFixed(2));
    rawHighs[j] = Number((rawHighs[j] * scale).toFixed(2));
    rawLows[j] = Number((rawLows[j] * scale).toFixed(2));
    rawCloses[j] = Number((rawCloses[j] * scale).toFixed(2));
  }

  // Calculate technicals
  const sma20 = calculateSMA(rawCloses, 20);
  const sma50 = calculateSMA(rawCloses, 50);
  const sma200 = calculateSMA(rawCloses, 200);
  const ema12 = calculateEMA(rawCloses, 12);
  const ema26 = calculateEMA(rawCloses, 26);
  const rsi = calculateRSI(rawCloses, 14);
  const { macdLine, macdSignal, macdHist } = calculateMACD(rawCloses);
  const { bbUpper, bbMiddle, bbLower } = calculateBollingerBands(rawCloses, 20, 2);
  const atr = calculateATR(rawHighs, rawLows, rawCloses, 14);
  const obv = calculateOBV(rawCloses, rawVolumes);

  for (let k = 0; k < rawCloses.length; k++) {
    const prev = k > 0 ? rawCloses[k - 1] : rawOpens[k];
    const change = Number((rawCloses[k] - prev).toFixed(2));
    const changePercent = Number(((change / prev) * 100).toFixed(2));
    const vwap = Number(((rawHighs[k] + rawLows[k] + rawCloses[k]) / 3).toFixed(2));

    history.push({
      timestamp: dates[k],
      open: rawOpens[k],
      high: rawHighs[k],
      low: rawLows[k],
      close: rawCloses[k],
      volume: rawVolumes[k],
      vwap,
      change,
      changePercent,
      sma20: sma20[k],
      sma50: sma50[k],
      sma200: sma200[k],
      ema12: ema12[k],
      ema26: ema26[k],
      rsi: rsi[k],
      macd: macdLine[k],
      macdSignal: macdSignal[k],
      macdHist: macdHist[k],
      bbUpper: bbUpper[k],
      bbMiddle: bbMiddle[k],
      bbLower: bbLower[k],
      atr: atr[k],
      obv: obv[k],
    });
  }

  historyCache.set(normSymbol, history);
  return history;
}

// Master Sentiment Data Generator
export function getStockSentiment(symbol: string): SentimentData {
  const stock = STOCKS_CATALOG.find((s) => s.symbol === symbol.toUpperCase()) || STOCKS_CATALOG[0];
  const isBullish = stock.aiSignal.direction === 'BULLISH';
  const score = isBullish ? 68 + Math.floor(Math.random() * 20) : stock.aiSignal.direction === 'BEARISH' ? -45 - Math.floor(Math.random() * 25) : 12;

  return {
    symbol: stock.symbol,
    overallMood: score > 20 ? 'POSITIVE' : score < -20 ? 'NEGATIVE' : 'NEUTRAL',
    score,
    positivePercent: isBullish ? 68 : 34,
    neutralPercent: 22,
    negativePercent: isBullish ? 10 : 44,
    newsVolume24h: 1420 + Math.floor(Math.random() * 800),
    sentimentTrend: isBullish ? 'IMPROVING' : 'STABLE',
    headlines: [
      {
        id: 'news-1',
        title: `${stock.name} expands institutional AI hardware footprint amidst rising enterprise demand`,
        source: 'FinTech Pulse',
        publishedAt: '2 hours ago',
        sentiment: 'POSITIVE',
        impactScore: 5,
        summary: 'Record datacenter investments and proprietary silicon efficiency benchmarks bolster multi-quarter backlog visibility.',
      },
      {
        id: 'news-2',
        title: `Wall Street analysts revise Q3 revenue forecasts upward for ${stock.symbol}`,
        source: 'Global Market Intel',
        publishedAt: '5 hours ago',
        sentiment: 'POSITIVE',
        impactScore: 4,
        summary: 'Consensus estimates revised higher by 8.4% reflecting sustained operating margin leverage and global demand tailwinds.',
      },
      {
        id: 'news-3',
        title: `Macro regulatory overview: Tech supply chain logistics evaluate export guidance`,
        source: 'Macro Economics Review',
        publishedAt: '12 hours ago',
        sentiment: 'NEUTRAL',
        impactScore: 3,
        summary: 'Industry trade associations monitor ongoing cross-border semiconductor trade frameworks without near-term operational disruption.',
      },
      {
        id: 'news-4',
        title: `${stock.symbol} options open-interest exhibits elevated call volume at key resistance levels`,
        source: 'Quant Daily',
        publishedAt: '1 day ago',
        sentiment: 'POSITIVE',
        impactScore: 4,
        summary: 'Implied volatility skew highlights institutional positioning for continuation of multi-week technical breakout.',
      },
    ],
  };
}

// Major Market Indices
export const MARKET_INDICES: MarketIndex[] = [
  {
    symbol: '^GSPC',
    name: 'S&P 500',
    price: 5626.02,
    change: 28.45,
    changePercent: 0.51,
    sparkline: [5580, 5592, 5604, 5598, 5615, 5626],
    high52w: 5669.67,
    low52w: 4103.78,
  },
  {
    symbol: '^IXIC',
    name: 'NASDAQ Composite',
    price: 17754.82,
    change: 145.20,
    changePercent: 0.82,
    sparkline: [17580, 17620, 17690, 17650, 17710, 17754],
    high52w: 18671.07,
    low52w: 12543.86,
  },
  {
    symbol: '^DJI',
    name: 'Dow Jones Industrial',
    price: 41175.08,
    change: 65.44,
    changePercent: 0.16,
    sparkline: [41020, 41080, 41110, 41090, 41150, 41175],
    high52w: 41376.00,
    low52w: 32327.42,
  },
  {
    symbol: '^NSEI',
    name: 'NIFTY 50',
    price: 25052.35,
    change: 187.45,
    changePercent: 0.75,
    sparkline: [24820, 24890, 24940, 24980, 25010, 25052],
    high52w: 25078.30,
    low52w: 18837.85,
  },
  {
    symbol: '^RUT',
    name: 'Russell 2000',
    price: 2218.40,
    change: 14.80,
    changePercent: 0.67,
    sparkline: [2190, 2200, 2205, 2198, 2212, 2218],
    high52w: 2263.80,
    low52w: 1633.67,
  },
  {
    symbol: '^VIX',
    name: 'CBOE Volatility Index',
    price: 15.24,
    change: -0.68,
    changePercent: -4.27,
    sparkline: [16.8, 16.4, 16.0, 15.8, 15.5, 15.24],
    high52w: 65.73,
    low52w: 11.52,
  },
];

// Sector Performance Heatmap
export const SECTOR_PERFORMANCE: SectorPerformance[] = [
  {
    sector: 'Technology & AI Hardware',
    change1D: 1.84,
    change1W: 3.92,
    change1M: 7.45,
    change1Y: 38.60,
    marketCapTrillion: 16.2,
    topStockSymbol: 'NVDA',
    topStockChange: 3.47,
    status: 'LEADER',
  },
  {
    sector: 'Communication Services',
    change1D: 1.15,
    change1W: 2.45,
    change1M: 4.80,
    change1Y: 29.10,
    marketCapTrillion: 6.8,
    topStockSymbol: 'META',
    topStockChange: 2.28,
    status: 'OUTPERFORMER',
  },
  {
    sector: 'Financials & Banking',
    change1D: 0.62,
    change1W: 1.10,
    change1M: 3.20,
    change1Y: 21.40,
    marketCapTrillion: 9.4,
    topStockSymbol: 'JPM',
    topStockChange: 0.95,
    status: 'OUTPERFORMER',
  },
  {
    sector: 'Consumer Discretionary',
    change1D: 0.48,
    change1W: 0.85,
    change1M: 2.10,
    change1Y: 16.80,
    marketCapTrillion: 8.1,
    topStockSymbol: 'AMZN',
    topStockChange: 1.37,
    status: 'NEUTRAL',
  },
  {
    sector: 'Healthcare & Biotech',
    change1D: -0.18,
    change1W: 0.40,
    change1M: 1.15,
    change1Y: 11.20,
    marketCapTrillion: 7.5,
    topStockSymbol: 'LLY',
    topStockChange: 1.12,
    status: 'NEUTRAL',
  },
  {
    sector: 'Energy & Petrochemicals',
    change1D: 0.35,
    change1W: -0.90,
    change1M: -1.80,
    change1Y: 5.40,
    marketCapTrillion: 4.6,
    topStockSymbol: 'XOM',
    topStockChange: 0.45,
    status: 'UNDERPERFORMER',
  },
  {
    sector: 'Industrials & Aerospace',
    change1D: 0.55,
    change1W: 1.20,
    change1M: 2.90,
    change1Y: 18.50,
    marketCapTrillion: 5.9,
    topStockSymbol: 'GE',
    topStockChange: 1.40,
    status: 'OUTPERFORMER',
  },
  {
    sector: 'Utilities & Real Estate',
    change1D: -0.42,
    change1W: -0.80,
    change1M: 0.50,
    change1Y: 8.20,
    marketCapTrillion: 3.2,
    topStockSymbol: 'NEE',
    topStockChange: -0.30,
    status: 'LAGGARD',
  },
];
