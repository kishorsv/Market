// /lib/market-data/normalizers/index.ts
import { DataFreshness, ExchangeCode, AssetClass, NormalizedQuote, MarketStatus } from '../types';

export function calculateFreshness(timestampIso: string, isStreamingActive: boolean = true): DataFreshness {
  const diffMs = Date.now() - new Date(timestampIso).getTime();
  if (diffMs < 5000 && isStreamingActive) return 'LIVE';
  if (diffMs < 30000) return 'DELAYED';
  if (diffMs < 120000) return 'STALE';
  return 'OFFLINE';
}

export function normalizeSymbol(raw: string): { symbol: string; exchange: ExchangeCode; assetClass: AssetClass } {
  const clean = raw.trim().toUpperCase();

  if (clean.startsWith('^') || clean.includes('NIFTY') || clean.includes('SENSEX')) {
    return { symbol: clean, exchange: clean.includes('SENSEX') ? 'BSE' : 'NSE', assetClass: 'INDEX' };
  }
  if (clean.endsWith('-FUT') || clean.includes('FUT')) {
    return { symbol: clean, exchange: 'NFO', assetClass: 'FUTURE' };
  }
  if (clean.includes('CE') || clean.includes('PE')) {
    return { symbol: clean, exchange: 'NFO', assetClass: 'OPTION' };
  }
  if (clean.includes('GOLD') || clean.includes('SILVER') || clean.includes('CRUDE')) {
    return { symbol: clean, exchange: 'MCX', assetClass: 'COMMODITY' };
  }
  if (clean.includes('USDINR') || clean.includes('EURINR')) {
    return { symbol: clean, exchange: 'NSE', assetClass: 'CURRENCY' };
  }

  return { symbol: clean, exchange: 'NSE', assetClass: 'EQUITY' };
}

export function getIndianMarketStatus(): MarketStatus {
  // IST is UTC + 5:30
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utc + 3600000 * 5.5);

  const dayOfWeek = ist.getDay(); // 0 = Sun, 6 = Sat
  const hour = ist.getHours();
  const minute = ist.getMinutes();
  const timeInMinutes = hour * 60 + minute;

  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  let session: MarketStatus['session'] = 'CLOSED';
  let isOpen = false;

  if (!isWeekend) {
    if (timeInMinutes >= 9 * 60 && timeInMinutes < 9 * 60 + 15) {
      session = 'PRE_OPEN';
      isOpen = true;
    } else if (timeInMinutes >= 9 * 60 + 15 && timeInMinutes <= 15 * 60 + 30) {
      session = 'REGULAR';
      isOpen = true;
    } else if (timeInMinutes > 15 * 60 + 30 && timeInMinutes <= 16 * 60) {
      session = 'POST_CLOSE';
      isOpen = false;
    } else {
      session = 'CLOSED';
      isOpen = false;
    }
  }

  const todayStr = ist.toISOString().split('T')[0];

  return {
    exchange: 'NSE',
    session,
    isOpen,
    serverTime: ist.toISOString(),
    nextOpen: `${todayStr}T09:15:00.000+05:30`,
    nextClose: `${todayStr}T15:30:00.000+05:30`,
    tradingDay: todayStr,
    timezone: 'Asia/Kolkata',
  };
}
