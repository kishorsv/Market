export type DividendSafetyRating = 'VERY_SAFE' | 'SAFE' | 'BORDERLINE' | 'UNSAFE' | 'VERY_UNSAFE';

export type DividendFrequency = 'Quarterly' | 'Monthly' | 'Semi-Annual' | 'Annual';

export interface QuarterlyPayoutRecord {
  period: string; // e.g. "Q1 2024"
  year: number;
  quarter: number;
  exDate: string;
  payDate: string;
  amount: number; // payout per share in currency
  splitAdjustedAmount?: number;
  type: 'Regular' | 'Special';
}

export interface AnnualPayoutHistory {
  year: number;
  totalPayout: number;
  averageYield: number; // %
  payoutRatio: number; // %
  yoyGrowthPercent: number; // % YoY growth
  averageStockPrice: number;
}

export interface DividendSafetyAnalysis {
  score: number; // 0 to 100
  rating: DividendSafetyRating;
  payoutRatioPercent: number;
  fcfPayoutRatioPercent: number;
  consecutiveYearsGrowth: number;
  streakTitle: string; // e.g., "Dividend Aristocrat (25+ yrs)", "Dividend King (50+ yrs)", "Contender (10+ yrs)"
  verdict: string;
  strengths: string[];
  risks: string[];
}

export interface TrackedAssetDividendData {
  symbol: string;
  name: string;
  sector: string;
  currency: string;
  currentPrice: number;
  annualDividend: number; // $ per share
  dividendYield: number; // % (e.g. 4.40)
  payoutRatio: number; // % of EPS (e.g. 64.2)
  fcfPayoutRatio: number; // % of FCF (e.g. 48.5)
  frequency: DividendFrequency;
  quarterlyPayout: number; // annualDividend / 4
  consecutiveYearsGrowth: number;
  growthRate1Y: number; // %
  growthRate3Y: number; // % CAGR
  growthRate5Y: number; // % CAGR
  nextExDate: string;
  nextPayDate: string;
  daysUntilExDate: number;
  safety: DividendSafetyAnalysis;
  annualHistory: AnnualPayoutHistory[];
  quarterlyHistory: QuarterlyPayoutRecord[];
  
  // Holding-specific metrics (when tracked in user's portfolio)
  sharesHeld?: number;
  totalCost?: number;
  averageEntryPrice?: number;
  annualIncome?: number; // sharesHeld * annualDividend
  monthlyIncome?: number; // annualIncome / 12
  yieldOnCost?: number; // (annualDividend / averageEntryPrice) * 100
}

export interface PortfolioDividendAggregation {
  totalPortfolioValue: number;
  totalAnnualIncome: number;
  portfolioWeightedYield: number;
  portfolioWeightedYieldOnCost: number;
  monthlyAverageIncome: number;
  dividendPayingPositionsCount: number;
  totalPositionsCount: number;
  monthlyCashFlow: Array<{
    month: string;
    monthIndex: number;
    amount: number;
    payers: Array<{ symbol: string; amount: number }>;
  }>;
}

export interface DripSimulationPoint {
  year: number;
  age: number;
  portfolioValueWithDrip: number;
  portfolioValueWithoutDrip: number;
  cumulativeDividendsReceived: number;
  annualDividendIncomeWithDrip: number;
  annualDividendIncomeWithoutDrip: number;
  totalContributedCapital: number;
}
