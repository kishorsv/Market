// /lib/market-data/types/index.ts
// Production-grade market data types for Indian & Global financial instruments

export type AssetClass = 'EQUITY' | 'INDEX' | 'ETF' | 'FUTURE' | 'OPTION' | 'COMMODITY' | 'CURRENCY';
export type ExchangeCode = 'NSE' | 'BSE' | 'MCX' | 'NFO' | 'BFO' | 'NASDAQ' | 'NYSE';
export type DataFreshness = 'LIVE' | 'DELAYED' | 'STALE' | 'OFFLINE';
export type MarketSessionStatus = 'PRE_OPEN' | 'REGULAR' | 'POST_CLOSE' | 'CLOSED' | 'HOLIDAY';
export type OptionType = 'CE' | 'PE'; // Call European, Put European (standard for Indian markets)

export interface MarketStatus {
  exchange: ExchangeCode;
  session: MarketSessionStatus;
  isOpen: boolean;
  serverTime: string;
  nextOpen: string;
  nextClose: string;
  tradingDay: string;
  timezone: string; // e.g. "Asia/Kolkata"
}

export interface NormalizedQuote {
  symbol: string;
  name: string;
  exchange: ExchangeCode;
  assetClass: AssetClass;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  previousClose: number;
  volume: number;
  value?: number; // Total turnover
  vwap?: number;
  marketCap?: number;
  peRatio?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  dividendYield?: number;
  lotSize?: number;
  tickSize?: number;
  timestamp: string;
  source: string;
  freshness: DataFreshness;
  isLive: boolean;
}

export interface NormalizedCandle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap?: number;
}

export interface MarketDepthLevel {
  orders: number;
  quantity: number;
  price: number;
}

export interface MarketDepth {
  symbol: string;
  exchange: ExchangeCode;
  timestamp: string;
  bids: MarketDepthLevel[]; // 5 best buy levels
  asks: MarketDepthLevel[]; // 5 best sell levels
  totalBuyQuantity: number;
  totalSellQuantity: number;
  spread: number;
  spreadPercent: number;
  freshness: DataFreshness;
}

export interface OptionGreeks {
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  rho?: number;
  impliedVolatility: number;
}

export interface OptionContract {
  symbol: string;
  underlying: string;
  strikePrice: number;
  optionType: OptionType;
  expiry: string;
  ltp: number;
  change: number;
  changePercent: number;
  volume: number;
  openInterest: number;
  changeInOI: number;
  impliedVolatility: number;
  greeks?: OptionGreeks;
  bidPrice?: number;
  askPrice?: number;
}

export interface OptionChainStrike {
  strikePrice: number;
  call: OptionContract;
  put: OptionContract;
  isATM: boolean;
}

export interface OptionChain {
  underlyingSymbol: string;
  underlyingPrice: number;
  exchange: ExchangeCode;
  expiryDate: string;
  availableExpiries: string[];
  strikes: OptionChainStrike[];
  pcrOI: number; // Put-Call Ratio by Open Interest
  pcrVolume: number; // Put-Call Ratio by Volume
  maxPainStrike: number;
  totalCallOI: number;
  totalPutOI: number;
  timestamp: string;
  freshness: DataFreshness;
}

export interface FuturesContract {
  symbol: string;
  underlying: string;
  exchange: ExchangeCode;
  expiry: string;
  expiryType: 'NEAR' | 'NEXT' | 'FAR';
  lastPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  openInterest: number;
  changeInOI: number;
  basis: number; // Futures price - Spot price
  basisPercent: number;
  underlyingSpotPrice: number;
  lotSize: number;
  timestamp: string;
  freshness: DataFreshness;
}

export interface CorporateAction {
  id: string;
  symbol: string;
  companyName: string;
  actionType: 'DIVIDEND' | 'SPLIT' | 'BONUS' | 'RIGHTS' | 'EARNINGS' | 'AGM';
  recordDate?: string;
  exDate: string;
  description: string;
  amount?: number;
  ratio?: string;
}

export interface InstrumentSearchItem {
  symbol: string;
  name: string;
  exchange: ExchangeCode;
  assetClass: AssetClass;
  price: number;
  changePercent: number;
  lotSize?: number;
}

export interface MarketDataProvider {
  name: string;
  isConfigured(): boolean;
  getMarketStatus(exchange?: ExchangeCode): Promise<MarketStatus>;
  getQuote(symbol: string): Promise<NormalizedQuote>;
  getQuotes(symbols: string[]): Promise<NormalizedQuote[]>;
  getHistoricalData(symbol: string, timeframe: string): Promise<NormalizedCandle[]>;
  getMarketDepth(symbol: string): Promise<MarketDepth>;
  getOptionChain(underlying: string, expiry?: string): Promise<OptionChain>;
  getFutures(underlying: string): Promise<FuturesContract[]>;
  searchInstrument(query: string): Promise<InstrumentSearchItem[]>;
  getCorporateActions(symbol?: string): Promise<CorporateAction[]>;
}
