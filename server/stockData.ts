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
  // --- Financials & Banking ---
  {
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    exchange: 'NYSE',
    sector: 'Financials & Banking',
    industry: 'Diversified Banking & Capital Markets',
    country: 'United States',
    currency: 'USD',
    price: 218.40,
    previousClose: 216.35,
    change: 2.05,
    changePercent: 0.95,
    dayHigh: 219.50,
    dayLow: 215.80,
    fiftyTwoWeekHigh: 225.48,
    fiftyTwoWeekLow: 140.20,
    volume: 8400000,
    avgVolume: 9200000,
    marketCap: 625000000000,
    peRatio: 12.4,
    forwardPE: 11.8,
    eps: 17.61,
    dividendYield: 2.15,
    beta: 1.08,
    revenue: 162400000000,
    profitMargin: 34.2,
    debtToEquity: 1.45,
    freeCashFlow: 54000000000,
    description: 'Largest banking institution in the United States, managing trillions in assets across consumer banking, institutional investment banking, and asset management.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 78,
      targetPrice30d: 232.00,
      expectedReturn30d: 6.23,
    },
    ytdChangePercent: 28.40,
  },
  {
    symbol: 'BAC',
    name: 'Bank of America Corp.',
    exchange: 'NYSE',
    sector: 'Financials & Banking',
    industry: 'Consumer & Commercial Banking',
    country: 'United States',
    currency: 'USD',
    price: 39.80,
    previousClose: 39.50,
    change: 0.30,
    changePercent: 0.76,
    dayHigh: 40.10,
    dayLow: 39.30,
    fiftyTwoWeekHigh: 44.44,
    fiftyTwoWeekLow: 24.96,
    volume: 32500000,
    avgVolume: 38000000,
    marketCap: 310000000000,
    peRatio: 13.8,
    forwardPE: 11.2,
    eps: 2.88,
    dividendYield: 2.61,
    beta: 1.35,
    revenue: 101000000000,
    profitMargin: 24.8,
    debtToEquity: 1.25,
    freeCashFlow: 26000000000,
    description: 'Major American multinational investment bank and financial services holding company with extensive retail branching and commercial lending.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'MEDIUM',
      score: 64,
      targetPrice30d: 42.50,
      expectedReturn30d: 6.78,
    },
    ytdChangePercent: 18.20,
  },
  {
    symbol: 'GS',
    name: 'Goldman Sachs Group Inc.',
    exchange: 'NYSE',
    sector: 'Financials & Banking',
    industry: 'Investment Banking & Wealth Management',
    country: 'United States',
    currency: 'USD',
    price: 485.60,
    previousClose: 479.80,
    change: 5.80,
    changePercent: 1.21,
    dayHigh: 488.20,
    dayLow: 478.50,
    fiftyTwoWeekHigh: 517.26,
    fiftyTwoWeekLow: 289.36,
    volume: 2100000,
    avgVolume: 2400000,
    marketCap: 160000000000,
    peRatio: 15.6,
    forwardPE: 13.4,
    eps: 31.12,
    dividendYield: 2.47,
    beta: 1.38,
    revenue: 49500000000,
    profitMargin: 22.4,
    debtToEquity: 2.1,
    freeCashFlow: 18500000000,
    description: 'Global investment banking, securities, and investment management firm serving institutional corporations, governments, and ultra-high-net-worth clients.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 79,
      targetPrice30d: 520.00,
      expectedReturn30d: 7.08,
    },
    ytdChangePercent: 26.50,
  },
  // --- Healthcare & Biotech ---
  {
    symbol: 'LLY',
    name: 'Eli Lilly and Company',
    exchange: 'NYSE',
    sector: 'Healthcare & Biotech',
    industry: 'Pharmaceuticals & Metabolic Medicine',
    country: 'United States',
    currency: 'USD',
    price: 935.20,
    previousClose: 924.80,
    change: 10.40,
    changePercent: 1.12,
    dayHigh: 942.00,
    dayLow: 922.00,
    fiftyTwoWeekHigh: 972.53,
    fiftyTwoWeekLow: 516.57,
    volume: 2800000,
    avgVolume: 3200000,
    marketCap: 890000000000,
    peRatio: 114.2,
    forwardPE: 42.6,
    eps: 8.19,
    dividendYield: 0.56,
    beta: 0.42,
    revenue: 38200000000,
    profitMargin: 20.8,
    debtToEquity: 1.82,
    freeCashFlow: 5400000000,
    description: 'Leading global pharmaceutical corporation known for breakthrough metabolic therapeutics (Mounjaro, Zepbound), oncology treatments, and neurological medicines.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 83,
      targetPrice30d: 995.00,
      expectedReturn30d: 6.39,
    },
    ytdChangePercent: 62.40,
  },
  {
    symbol: 'UNH',
    name: 'UnitedHealth Group Inc.',
    exchange: 'NYSE',
    sector: 'Healthcare & Biotech',
    industry: 'Managed Healthcare & Pharmacy Benefits',
    country: 'United States',
    currency: 'USD',
    price: 582.10,
    previousClose: 584.20,
    change: -2.10,
    changePercent: -0.36,
    dayHigh: 586.00,
    dayLow: 579.50,
    fiftyTwoWeekHigh: 606.37,
    fiftyTwoWeekLow: 436.38,
    volume: 2900000,
    avgVolume: 3400000,
    marketCap: 535000000000,
    peRatio: 36.8,
    forwardPE: 19.5,
    eps: 15.82,
    dividendYield: 1.44,
    beta: 0.62,
    revenue: 371600000000,
    profitMargin: 5.8,
    debtToEquity: 0.74,
    freeCashFlow: 29000000000,
    description: 'Largest healthcare company in the world by revenue, providing health insurance (UnitedHealthcare) and health services technology (Optum).',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: 66,
      targetPrice30d: 610.00,
      expectedReturn30d: 4.79,
    },
    ytdChangePercent: 12.80,
  },
  // --- Energy & Petrochemicals ---
  {
    symbol: 'XOM',
    name: 'Exxon Mobil Corporation',
    exchange: 'NYSE',
    sector: 'Energy & Petrochemicals',
    industry: 'Integrated Oil & Natural Gas',
    country: 'United States',
    currency: 'USD',
    price: 116.40,
    previousClose: 115.88,
    change: 0.52,
    changePercent: 0.45,
    dayHigh: 117.20,
    dayLow: 115.40,
    fiftyTwoWeekHigh: 126.34,
    fiftyTwoWeekLow: 95.77,
    volume: 14200000,
    avgVolume: 17500000,
    marketCap: 465000000000,
    peRatio: 14.1,
    forwardPE: 12.8,
    eps: 8.25,
    dividendYield: 3.26,
    beta: 0.95,
    revenue: 344500000000,
    profitMargin: 10.4,
    debtToEquity: 0.18,
    freeCashFlow: 36100000000,
    description: 'Multinational oil and gas giant exploring and producing crude oil, liquefied natural gas, and chemical polymers worldwide.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'MEDIUM',
      score: 58,
      targetPrice30d: 122.00,
      expectedReturn30d: 4.81,
    },
    ytdChangePercent: 18.90,
  },
  {
    symbol: 'CVX',
    name: 'Chevron Corporation',
    exchange: 'NYSE',
    sector: 'Energy & Petrochemicals',
    industry: 'Upstream & Downstream Energy',
    country: 'United States',
    currency: 'USD',
    price: 148.20,
    previousClose: 148.80,
    change: -0.60,
    changePercent: -0.40,
    dayHigh: 149.50,
    dayLow: 147.20,
    fiftyTwoWeekHigh: 167.11,
    fiftyTwoWeekLow: 139.62,
    volume: 7800000,
    avgVolume: 8900000,
    marketCap: 275000000000,
    peRatio: 14.7,
    forwardPE: 13.1,
    eps: 10.08,
    dividendYield: 4.40,
    beta: 1.10,
    revenue: 200900000000,
    profitMargin: 10.1,
    debtToEquity: 0.15,
    freeCashFlow: 19800000000,
    description: 'Integrated energy company engaged in petroleum exploration, refining, power generation, and carbon capture infrastructure.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'LOW',
      uncertainty: 'HIGH',
      score: 52,
      targetPrice30d: 153.00,
      expectedReturn30d: 3.24,
    },
    ytdChangePercent: -0.65,
  },
  // --- Industrials & Aerospace ---
  {
    symbol: 'GE',
    name: 'GE Aerospace',
    exchange: 'NYSE',
    sector: 'Industrials & Aerospace',
    industry: 'Commercial & Defense Jet Engines',
    country: 'United States',
    currency: 'USD',
    price: 188.70,
    previousClose: 186.10,
    change: 2.60,
    changePercent: 1.40,
    dayHigh: 190.20,
    dayLow: 185.50,
    fiftyTwoWeekHigh: 194.25,
    fiftyTwoWeekLow: 86.10,
    volume: 5200000,
    avgVolume: 6100000,
    marketCap: 205000000000,
    peRatio: 34.2,
    forwardPE: 31.5,
    eps: 5.52,
    dividendYield: 0.60,
    beta: 1.22,
    revenue: 67900000000,
    profitMargin: 15.6,
    debtToEquity: 0.68,
    freeCashFlow: 6200000000,
    description: 'Premier aviation propulsion manufacturer powering thousands of commercial airliners and military aircraft globally.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 84,
      targetPrice30d: 206.00,
      expectedReturn30d: 9.17,
    },
    ytdChangePercent: 78.40,
  },
  {
    symbol: 'CAT',
    name: 'Caterpillar Inc.',
    exchange: 'NYSE',
    sector: 'Industrials & Aerospace',
    industry: 'Heavy Machinery & Mining Equipment',
    country: 'United States',
    currency: 'USD',
    price: 372.40,
    previousClose: 369.20,
    change: 3.20,
    changePercent: 0.87,
    dayHigh: 375.00,
    dayLow: 368.10,
    fiftyTwoWeekHigh: 384.50,
    fiftyTwoWeekLow: 223.22,
    volume: 2400000,
    avgVolume: 2900000,
    marketCap: 182000000000,
    peRatio: 17.2,
    forwardPE: 16.4,
    eps: 21.65,
    dividendYield: 1.52,
    beta: 1.15,
    revenue: 67100000000,
    profitMargin: 15.8,
    debtToEquity: 1.85,
    freeCashFlow: 10400000000,
    description: 'World’s foremost manufacturer of construction equipment, mining bulldozers, diesel-electric locomotives, and gas turbines.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 76,
      targetPrice30d: 395.00,
      expectedReturn30d: 6.07,
    },
    ytdChangePercent: 27.50,
  },
  // --- Utilities & Real Estate ---
  {
    symbol: 'NEE',
    name: 'NextEra Energy Inc.',
    exchange: 'NYSE',
    sector: 'Utilities & Real Estate',
    industry: 'Renewable Power & Regulated Utilities',
    country: 'United States',
    currency: 'USD',
    price: 82.40,
    previousClose: 82.65,
    change: -0.25,
    changePercent: -0.30,
    dayHigh: 83.10,
    dayLow: 81.90,
    fiftyTwoWeekHigh: 85.90,
    fiftyTwoWeekLow: 47.15,
    volume: 7100000,
    avgVolume: 8400000,
    marketCap: 170000000000,
    peRatio: 24.1,
    forwardPE: 22.8,
    eps: 3.42,
    dividendYield: 2.50,
    beta: 0.58,
    revenue: 28100000000,
    profitMargin: 26.5,
    debtToEquity: 1.48,
    freeCashFlow: 4100000000,
    description: 'Leading clean energy producer operating Florida Power & Light alongside the world’s largest fleet of utility-scale wind and solar installations.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: 60,
      targetPrice30d: 87.00,
      expectedReturn30d: 5.58,
    },
    ytdChangePercent: 32.10,
  },
  // --- Consumer Staples ---
  {
    symbol: 'WMT',
    name: 'Walmart Inc.',
    exchange: 'NYSE',
    sector: 'Consumer Staples',
    industry: 'Hypermarkets & Global E-Commerce',
    country: 'United States',
    currency: 'USD',
    price: 79.40,
    previousClose: 78.90,
    change: 0.50,
    changePercent: 0.63,
    dayHigh: 80.10,
    dayLow: 78.70,
    fiftyTwoWeekHigh: 81.25,
    fiftyTwoWeekLow: 49.85,
    volume: 16500000,
    avgVolume: 19200000,
    marketCap: 640000000000,
    peRatio: 33.4,
    forwardPE: 28.5,
    eps: 2.38,
    dividendYield: 1.05,
    beta: 0.52,
    revenue: 648100000000,
    profitMargin: 2.4,
    debtToEquity: 0.72,
    freeCashFlow: 15100000000,
    description: 'The world’s highest-revenue retail enterprise, operating discount stores, supercenters, and rapid grocery fulfillment.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 82,
      targetPrice30d: 85.00,
      expectedReturn30d: 7.05,
    },
    ytdChangePercent: 49.50,
  },
  {
    symbol: 'COST',
    name: 'Costco Wholesale Corp.',
    exchange: 'NASDAQ',
    sector: 'Consumer Staples',
    industry: 'Membership Warehouse Clubs',
    country: 'United States',
    currency: 'USD',
    price: 902.10,
    previousClose: 891.80,
    change: 10.30,
    changePercent: 1.15,
    dayHigh: 908.50,
    dayLow: 890.20,
    fiftyTwoWeekHigh: 923.83,
    fiftyTwoWeekLow: 544.15,
    volume: 1800000,
    avgVolume: 2100000,
    marketCap: 400000000000,
    peRatio: 54.8,
    forwardPE: 48.2,
    eps: 16.46,
    dividendYield: 0.52,
    beta: 0.74,
    revenue: 254400000000,
    profitMargin: 2.9,
    debtToEquity: 0.28,
    freeCashFlow: 7600000000,
    description: 'International membership warehouse chain offering bulk merchandise with high member retention and disciplined fee economics.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 80,
      targetPrice30d: 955.00,
      expectedReturn30d: 5.86,
    },
    ytdChangePercent: 37.80,
  },
  {
    symbol: 'NIFTY 50',
    name: 'NSE NIFTY 50 Benchmark Index',
    exchange: 'NSE',
    sector: 'Benchmark Index',
    industry: 'Broad Market Equity Index',
    country: 'India',
    currency: 'INR',
    price: 24852.15,
    previousClose: 24649.75,
    change: 202.40,
    changePercent: 0.82,
    dayHigh: 24920.00,
    dayLow: 24650.00,
    fiftyTwoWeekHigh: 25350.00,
    fiftyTwoWeekLow: 18837.85,
    volume: 285000000,
    avgVolume: 260000000,
    marketCap: 195000000000000,
    peRatio: 22.8,
    forwardPE: 20.4,
    eps: 1098.5,
    dividendYield: 0.0122,
    beta: 1.00,
    revenue: 12500000000000,
    profitMargin: 14.5,
    debtToEquity: 0.45,
    freeCashFlow: 850000000000,
    description: 'Flagship index on the National Stock Exchange of India, tracking 50 largest and most liquid Indian blue-chip equities across 14 key economic sectors.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 82,
      targetPrice30d: 25650.00,
      expectedReturn30d: 3.21,
    },
    ytdChangePercent: 15.40,
  },
  {
    symbol: 'SENSEX',
    name: 'BSE SENSEX Benchmark Index',
    exchange: 'BSE',
    sector: 'Benchmark Index',
    industry: 'Large-Cap Benchmark',
    country: 'India',
    currency: 'INR',
    price: 81420.50,
    previousClose: 80928.20,
    change: 492.30,
    changePercent: 0.61,
    dayHigh: 81650.00,
    dayLow: 80900.00,
    fiftyTwoWeekHigh: 82725.28,
    fiftyTwoWeekLow: 65120.00,
    volume: 182000000,
    avgVolume: 175000000,
    marketCap: 172000000000000,
    peRatio: 23.5,
    forwardPE: 21.1,
    eps: 3480.00,
    dividendYield: 0.0115,
    beta: 0.98,
    revenue: 11000000000000,
    profitMargin: 15.1,
    debtToEquity: 0.40,
    freeCashFlow: 780000000000,
    description: 'The S&P BSE SENSEX is the benchmark index of the Bombay Stock Exchange (BSE), comprising 30 prominent, financially sound Indian conglomerates and sector leaders.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 79,
      targetPrice30d: 83800.00,
      expectedReturn30d: 2.92,
    },
    ytdChangePercent: 14.20,
  },
  {
    symbol: 'BANK NIFTY',
    name: 'NSE Nifty Bank Sector Index',
    exchange: 'NSE',
    sector: 'Financial Services',
    industry: 'Banking & Financial Sector',
    country: 'India',
    currency: 'INR',
    price: 52140.80,
    previousClose: 51598.70,
    change: 542.10,
    changePercent: 1.05,
    dayHigh: 52380.00,
    dayLow: 51600.00,
    fiftyTwoWeekHigh: 53357.70,
    fiftyTwoWeekLow: 42105.40,
    volume: 145000000,
    avgVolume: 138000000,
    marketCap: 75000000000000,
    peRatio: 16.4,
    forwardPE: 14.8,
    eps: 3197.60,
    dividendYield: 0.0095,
    beta: 1.18,
    revenue: 8500000000000,
    profitMargin: 18.2,
    debtToEquity: 1.20,
    freeCashFlow: 490000000000,
    description: 'Composed of the 12 most liquid and large-cap Indian banking stocks listed on the NSE, serving as the benchmark for financial sector performance and derivatives volumes.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 84,
      targetPrice30d: 54300.00,
      expectedReturn30d: 4.14,
    },
    ytdChangePercent: 13.80,
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    industry: 'Private Banking & Credit Services',
    country: 'India',
    currency: 'INR',
    price: 1642.50,
    previousClose: 1635.15,
    change: 7.35,
    changePercent: 0.45,
    dayHigh: 1654.00,
    dayLow: 1632.00,
    fiftyTwoWeekHigh: 1794.00,
    fiftyTwoWeekLow: 1363.55,
    volume: 18500000,
    avgVolume: 16200000,
    marketCap: 12500000000000,
    peRatio: 19.8,
    forwardPE: 17.2,
    eps: 83.25,
    dividendYield: 0.0118,
    beta: 0.92,
    revenue: 2850000000000,
    profitMargin: 23.4,
    debtToEquity: 0.85,
    freeCashFlow: 380000000000,
    description: 'India’s largest private sector bank by market capitalization and customer base, leading in retail banking, mortgage origination, credit cards, and digital payments.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 77,
      targetPrice30d: 1750.00,
      expectedReturn30d: 6.54,
    },
    ytdChangePercent: 3.40,
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    industry: 'Diversified Banking & Financial Services',
    country: 'India',
    currency: 'INR',
    price: 1218.70,
    previousClose: 1205.40,
    change: 13.30,
    changePercent: 1.10,
    dayHigh: 1228.00,
    dayLow: 1202.00,
    fiftyTwoWeekHigh: 1257.80,
    fiftyTwoWeekLow: 898.85,
    volume: 14200000,
    avgVolume: 12900000,
    marketCap: 8550000000000,
    peRatio: 18.2,
    forwardPE: 15.8,
    eps: 66.95,
    dividendYield: 0.0082,
    beta: 1.05,
    revenue: 1860000000000,
    profitMargin: 22.8,
    debtToEquity: 0.80,
    freeCashFlow: 310000000000,
    description: 'Premier private multinational banking institution with strong corporate relationships, high net interest margins, and expanding digital retail ecosystems.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 83,
      targetPrice30d: 1300.00,
      expectedReturn30d: 6.67,
    },
    ytdChangePercent: 22.40,
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    exchange: 'NSE',
    sector: 'Financial Services',
    industry: 'Public Sector Banking',
    country: 'India',
    currency: 'INR',
    price: 812.40,
    previousClose: 804.80,
    change: 7.60,
    changePercent: 0.94,
    dayHigh: 819.00,
    dayLow: 802.50,
    fiftyTwoWeekHigh: 912.00,
    fiftyTwoWeekLow: 555.25,
    volume: 22100000,
    avgVolume: 19800000,
    marketCap: 7250000000000,
    peRatio: 11.2,
    forwardPE: 9.8,
    eps: 72.50,
    dividendYield: 0.0170,
    beta: 1.15,
    revenue: 3800000000000,
    profitMargin: 16.5,
    debtToEquity: 0.95,
    freeCashFlow: 290000000000,
    description: 'India’s largest public commercial bank by asset size, deposits, and branches, holding approximately one-fourth market share in national banking.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: 75,
      targetPrice30d: 870.00,
      expectedReturn30d: 7.09,
    },
    ytdChangePercent: 26.50,
  },
  {
    symbol: 'BHARTIARTL',
    name: 'Bharti Airtel Limited',
    exchange: 'NSE',
    sector: 'Telecommunications',
    industry: 'Mobile, Broadband & Enterprise Connectivity',
    country: 'India',
    currency: 'INR',
    price: 1548.90,
    previousClose: 1532.50,
    change: 16.40,
    changePercent: 1.07,
    dayHigh: 1562.00,
    dayLow: 1528.00,
    fiftyTwoWeekHigh: 1595.00,
    fiftyTwoWeekLow: 901.40,
    volume: 8500000,
    avgVolume: 7900000,
    marketCap: 8900000000000,
    peRatio: 68.4,
    forwardPE: 42.1,
    eps: 22.65,
    dividendYield: 0.0052,
    beta: 0.72,
    revenue: 1500000000000,
    profitMargin: 10.2,
    debtToEquity: 1.35,
    freeCashFlow: 260000000000,
    description: 'Leading telecommunications provider operating across India and 14 African nations, expanding high-ARPU 5G subscriptions and digital enterprise cloud solutions.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 86,
      targetPrice30d: 1660.00,
      expectedReturn30d: 7.17,
    },
    ytdChangePercent: 49.80,
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Limited',
    exchange: 'NSE',
    sector: 'Consumer Cyclical',
    industry: 'Automobile Manufacturers & EV Solutions',
    country: 'India',
    currency: 'INR',
    price: 978.30,
    previousClose: 986.50,
    change: -8.20,
    changePercent: -0.83,
    dayHigh: 994.00,
    dayLow: 972.00,
    fiftyTwoWeekHigh: 1179.05,
    fiftyTwoWeekLow: 615.10,
    volume: 12800000,
    avgVolume: 11400000,
    marketCap: 3600000000000,
    peRatio: 10.8,
    forwardPE: 9.4,
    eps: 90.58,
    dividendYield: 0.0061,
    beta: 1.32,
    revenue: 4379000000000,
    profitMargin: 7.3,
    debtToEquity: 0.82,
    freeCashFlow: 240000000000,
    description: 'Leading global automotive manufacturer comprising Tata commercial and passenger electric vehicles along with Jaguar Land Rover (JLR) luxury marques.',
    aiSignal: {
      direction: 'NEUTRAL',
      confidence: 'MODERATE',
      uncertainty: 'MEDIUM',
      score: 64,
      targetPrice30d: 1040.00,
      expectedReturn30d: 6.31,
    },
    ytdChangePercent: 24.10,
  },
  {
    symbol: 'LT',
    name: 'Larsen & Toubro Limited',
    exchange: 'NSE',
    sector: 'Industrials',
    industry: 'Engineering, Infrastructure & EPC',
    country: 'India',
    currency: 'INR',
    price: 3585.00,
    previousClose: 3560.20,
    change: 24.80,
    changePercent: 0.70,
    dayHigh: 3615.00,
    dayLow: 3548.00,
    fiftyTwoWeekHigh: 3919.90,
    fiftyTwoWeekLow: 2862.00,
    volume: 3100000,
    avgVolume: 2900000,
    marketCap: 4930000000000,
    peRatio: 37.2,
    forwardPE: 31.8,
    eps: 96.35,
    dividendYield: 0.0095,
    beta: 0.85,
    revenue: 2211000000000,
    profitMargin: 6.8,
    debtToEquity: 0.90,
    freeCashFlow: 180000000000,
    description: 'India’s premier technology, engineering, construction, manufacturing and financial services conglomerate executing key national mega-infrastructure projects.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 81,
      targetPrice30d: 3820.00,
      expectedReturn30d: 6.55,
    },
    ytdChangePercent: 2.10,
  },
  {
    symbol: 'ITC',
    name: 'ITC Limited',
    exchange: 'NSE',
    sector: 'Consumer Defensive',
    industry: 'FMCG, Hotels, Paperboards & Agri-Business',
    country: 'India',
    currency: 'INR',
    price: 502.40,
    previousClose: 498.90,
    change: 3.50,
    changePercent: 0.70,
    dayHigh: 506.00,
    dayLow: 497.00,
    fiftyTwoWeekHigh: 518.50,
    fiftyTwoWeekLow: 399.30,
    volume: 16500000,
    avgVolume: 15200000,
    marketCap: 6270000000000,
    peRatio: 30.5,
    forwardPE: 27.6,
    eps: 16.45,
    dividendYield: 0.0275,
    beta: 0.62,
    revenue: 780000000000,
    profitMargin: 26.2,
    debtToEquity: 0.0,
    freeCashFlow: 170000000000,
    description: 'Diversified consumer goods conglomerate leading Indian FMCG foods, personal care, hospitality, branded paperboards, and agricultural commodity supply chains.',
    aiSignal: {
      direction: 'BULLISH',
      confidence: 'HIGH',
      uncertainty: 'LOW',
      score: 78,
      targetPrice30d: 535.00,
      expectedReturn30d: 6.49,
    },
    ytdChangePercent: 9.80,
  },
];

// Helper to reliably find any stock in the catalog with alias normalization
export function findStockInCatalog(symbol: string): StockSummary | undefined {
  if (!symbol) return undefined;
  const norm = decodeURIComponent(symbol).trim().toUpperCase();

  // 1. Direct match
  let stock = STOCKS_CATALOG.find((s) => s.symbol.toUpperCase() === norm);
  if (stock) return stock;

  // 2. Alias mapping
  const aliasMap: Record<string, string> = {
    'NIFTY': 'NIFTY 50',
    'NIFTY50': 'NIFTY 50',
    '^NSEI': 'NIFTY 50',
    'NSEI': 'NIFTY 50',
    'NIFTY 50 INDEX': 'NIFTY 50',
    'SENSEX': 'SENSEX',
    'BSE': 'SENSEX',
    '^BSESN': 'SENSEX',
    'BSESN': 'SENSEX',
    'BSE SENSEX': 'SENSEX',
    'BANKNIFTY': 'BANK NIFTY',
    'BANK NIFTY': 'BANK NIFTY',
    'NIFTY BANK': 'BANK NIFTY',
    '^NSEBANK': 'BANK NIFTY',
    'NSEBANK': 'BANK NIFTY',
    'HDFC': 'HDFCBANK',
    'HDFCBANK.NS': 'HDFCBANK',
    'RELIANCE.NS': 'RELIANCE',
    'TCS.NS': 'TCS',
    'INFY.NS': 'INFY',
    'ICICI': 'ICICIBANK',
    'ICICIBANK.NS': 'ICICIBANK',
    'SBI': 'SBIN',
    'SBIN.NS': 'SBIN',
    'AIRTEL': 'BHARTIARTL',
    'BHARTIARTL.NS': 'BHARTIARTL',
    'TATAMOTORS.NS': 'TATAMOTORS',
    'LT.NS': 'LT',
    'ITC.NS': 'ITC',
  };

  const target = aliasMap[norm];
  if (target) {
    stock = STOCKS_CATALOG.find((s) => s.symbol.toUpperCase() === target);
    if (stock) return stock;
  }

  // 3. Compact whitespace match
  const compactNorm = norm.replace(/[\s\-_^.]+/g, '');
  stock = STOCKS_CATALOG.find((s) => s.symbol.replace(/[\s\-_^.]+/g, '').toUpperCase() === compactNorm);
  if (stock) return stock;

  return undefined;
}

// Fallback generator to ensure the app never crashes with a 404 for unknown tickers
export function getOrCreateStock(symbol: string): StockSummary {
  const found = findStockInCatalog(symbol);
  if (found) return found;

  const normSymbol = decodeURIComponent(symbol).trim().toUpperCase();
  const rng = createSeededRandom(normSymbol + '_fallback');
  const basePrice = Math.round((100 + rng() * 2400) * 100) / 100;
  const change = Math.round((rng() * 40 - 20) * 100) / 100;
  const changePercent = Math.round((change / basePrice) * 10000) / 100;

  const synthetic: StockSummary = {
    symbol: normSymbol,
    name: `${normSymbol} Securities`,
    exchange: normSymbol.startsWith('^') || normSymbol.includes('NIFTY') || normSymbol.includes('SENSEX') ? 'NSE' : 'NSE',
    sector: 'Equity & Derivatives',
    industry: 'Capital Markets',
    country: 'India',
    currency: 'INR',
    price: basePrice,
    previousClose: Math.round((basePrice - change) * 100) / 100,
    change,
    changePercent,
    dayHigh: Math.round(basePrice * 1.018 * 100) / 100,
    dayLow: Math.round(basePrice * 0.982 * 100) / 100,
    fiftyTwoWeekHigh: Math.round(basePrice * 1.25 * 100) / 100,
    fiftyTwoWeekLow: Math.round(basePrice * 0.75 * 100) / 100,
    volume: 5000000 + Math.floor(rng() * 10000000),
    avgVolume: 4500000 + Math.floor(rng() * 8000000),
    marketCap: Math.round(basePrice * 1000000000),
    peRatio: 21.5,
    forwardPE: 19.2,
    eps: Math.round((basePrice / 21.5) * 100) / 100,
    dividendYield: 0.012,
    beta: 1.02,
    revenue: 500000000000,
    profitMargin: 12.4,
    debtToEquity: 0.5,
    freeCashFlow: 35000000000,
    description: `Real-time intelligence and quantitative analysis profile for ${normSymbol}.`,
    aiSignal: {
      direction: changePercent >= 0 ? 'BULLISH' : 'BEARISH',
      confidence: 'MODERATE',
      uncertainty: 'LOW',
      score: changePercent >= 0 ? 76 : 58,
      targetPrice30d: Math.round(basePrice * (1 + (changePercent >= 0 ? 0.05 : -0.03)) * 100) / 100,
      expectedReturn30d: changePercent >= 0 ? 5.0 : -3.0,
    },
    ytdChangePercent: Math.round(rng() * 30 * 100) / 100,
  };

  STOCKS_CATALOG.push(synthetic);
  return synthetic;
}

// In-memory cache for generated time-series historical data
const historyCache = new Map<string, PricePoint[]>();

// Generate high-fidelity multi-year price bars for any symbol
export function getStockHistory(symbol: string, barsCount: number = 365): PricePoint[] {
  const normSymbol = decodeURIComponent(symbol).trim().toUpperCase();
  if (historyCache.has(normSymbol)) {
    return historyCache.get(normSymbol)!;
  }

  const stock = findStockInCatalog(normSymbol) || getOrCreateStock(normSymbol);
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
  const norm = decodeURIComponent(symbol).trim().toUpperCase();
  const stock = findStockInCatalog(norm) || getOrCreateStock(norm);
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
  {
    sector: 'Consumer Staples',
    change1D: 0.82,
    change1W: 1.40,
    change1M: 3.10,
    change1Y: 22.40,
    marketCapTrillion: 4.8,
    topStockSymbol: 'COST',
    topStockChange: 1.15,
    status: 'OUTPERFORMER',
  },
];
