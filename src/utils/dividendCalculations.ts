import { StockSummary } from '../types/stock';
import {
  TrackedAssetDividendData,
  AnnualPayoutHistory,
  QuarterlyPayoutRecord,
  DividendSafetyAnalysis,
  PortfolioDividendAggregation,
  DripSimulationPoint,
} from '../types/dividend';

// Known institutional dividend profile benchmarks for major market leaders
interface KnownDividendProfile {
  consecutiveYearsGrowth: number;
  frequency: 'Quarterly' | 'Monthly' | 'Annual';
  baseAnnualDividend?: number;
  recentCagr5Y: number;
}

const KNOWN_PROFILES: Record<string, KnownDividendProfile> = {
  CVX: { consecutiveYearsGrowth: 37, frequency: 'Quarterly', baseAnnualDividend: 6.52, recentCagr5Y: 6.8 },
  XOM: { consecutiveYearsGrowth: 42, frequency: 'Quarterly', baseAnnualDividend: 3.80, recentCagr5Y: 4.2 },
  JPM: { consecutiveYearsGrowth: 14, frequency: 'Quarterly', baseAnnualDividend: 4.60, recentCagr5Y: 8.5 },
  BAC: { consecutiveYearsGrowth: 11, frequency: 'Quarterly', baseAnnualDividend: 1.04, recentCagr5Y: 8.1 },
  GS: { consecutiveYearsGrowth: 13, frequency: 'Quarterly', baseAnnualDividend: 12.00, recentCagr5Y: 15.4 },
  NEE: { consecutiveYearsGrowth: 30, frequency: 'Quarterly', baseAnnualDividend: 2.06, recentCagr5Y: 10.2 },
  CAT: { consecutiveYearsGrowth: 31, frequency: 'Quarterly', baseAnnualDividend: 5.64, recentCagr5Y: 7.9 },
  UNH: { consecutiveYearsGrowth: 15, frequency: 'Quarterly', baseAnnualDividend: 8.40, recentCagr5Y: 14.1 },
  LLY: { consecutiveYearsGrowth: 10, frequency: 'Quarterly', baseAnnualDividend: 5.20, recentCagr5Y: 15.2 },
  WMT: { consecutiveYearsGrowth: 51, frequency: 'Quarterly', baseAnnualDividend: 0.83, recentCagr5Y: 3.8 },
  COST: { consecutiveYearsGrowth: 20, frequency: 'Quarterly', baseAnnualDividend: 4.64, recentCagr5Y: 12.3 },
  AAPL: { consecutiveYearsGrowth: 12, frequency: 'Quarterly', baseAnnualDividend: 1.00, recentCagr5Y: 6.4 },
  MSFT: { consecutiveYearsGrowth: 20, frequency: 'Quarterly', baseAnnualDividend: 3.00, recentCagr5Y: 10.1 },
  META: { consecutiveYearsGrowth: 1, frequency: 'Quarterly', baseAnnualDividend: 2.00, recentCagr5Y: 0.0 },
  GOOGL: { consecutiveYearsGrowth: 1, frequency: 'Quarterly', baseAnnualDividend: 0.80, recentCagr5Y: 0.0 },
  NVDA: { consecutiveYearsGrowth: 6, frequency: 'Quarterly', baseAnnualDividend: 0.04, recentCagr5Y: 12.0 },
  GE: { consecutiveYearsGrowth: 4, frequency: 'Quarterly', baseAnnualDividend: 1.12, recentCagr5Y: 25.0 },
  SPY: { consecutiveYearsGrowth: 14, frequency: 'Quarterly', baseAnnualDividend: 6.86, recentCagr5Y: 6.1 },
  TCS: { consecutiveYearsGrowth: 18, frequency: 'Quarterly', baseAnnualDividend: 52.00, recentCagr5Y: 11.5 },
  INFY: { consecutiveYearsGrowth: 16, frequency: 'Quarterly', baseAnnualDividend: 36.50, recentCagr5Y: 9.8 },
  RELIANCE: { consecutiveYearsGrowth: 15, frequency: 'Annual', baseAnnualDividend: 10.50, recentCagr5Y: 7.5 },
};

/**
 * Calculates dividend safety score and rating based on payout ratio, debt, and cash flow
 */
export function calculateDividendSafety(
  payoutRatio: number,
  fcfPayoutRatio: number,
  debtToEquity: number,
  consecutiveYears: number,
  profitMargin: number
): DividendSafetyAnalysis {
  let score = 50;

  // Earnings payout ratio impact (35% weight)
  if (payoutRatio <= 0) {
    score -= 20; // Non-payer or negative earnings
  } else if (payoutRatio < 40) {
    score += 25; // Highly sustainable
  } else if (payoutRatio <= 65) {
    score += 15; // Solid & healthy
  } else if (payoutRatio <= 80) {
    score -= 5; // Elevated
  } else if (payoutRatio <= 100) {
    score -= 20; // Tight cushion
  } else {
    score -= 35; // Paying more than earned
  }

  // Free Cash Flow payout ratio impact (25% weight)
  if (fcfPayoutRatio > 0 && fcfPayoutRatio <= 50) {
    score += 15;
  } else if (fcfPayoutRatio > 75) {
    score -= 15;
  }

  // Consecutive growth streak impact (25% weight)
  if (consecutiveYears >= 50) {
    score += 25; // Dividend King
  } else if (consecutiveYears >= 25) {
    score += 20; // Dividend Aristocrat
  } else if (consecutiveYears >= 10) {
    score += 12; // Dividend Contender
  } else if (consecutiveYears >= 5) {
    score += 5; // Dividend Challenger
  }

  // Debt & Profit Margin stability (15% weight)
  if (debtToEquity < 0.5) score += 8;
  else if (debtToEquity > 1.8) score -= 10;

  if (profitMargin > 20) score += 7;
  else if (profitMargin < 5) score -= 8;

  const normalizedScore = Math.max(5, Math.min(99, Math.round(score)));

  let rating: DividendSafetyAnalysis['rating'] = 'SAFE';
  if (normalizedScore >= 80) rating = 'VERY_SAFE';
  else if (normalizedScore >= 65) rating = 'SAFE';
  else if (normalizedScore >= 45) rating = 'BORDERLINE';
  else if (normalizedScore >= 25) rating = 'UNSAFE';
  else rating = 'VERY_UNSAFE';

  let streakTitle = 'Dividend Initiator';
  if (consecutiveYears >= 50) streakTitle = 'Dividend King (50+ Yrs Growth)';
  else if (consecutiveYears >= 25) streakTitle = 'Dividend Aristocrat (25+ Yrs Growth)';
  else if (consecutiveYears >= 10) streakTitle = 'Dividend Contender (10+ Yrs Growth)';
  else if (consecutiveYears >= 5) streakTitle = 'Dividend Challenger (5+ Yrs Growth)';
  else if (consecutiveYears > 0) streakTitle = `${consecutiveYears} Years Growth Streak`;
  else streakTitle = 'Non-Dividend / Capital Reinvesting';

  const strengths: string[] = [];
  const risks: string[] = [];

  if (payoutRatio > 0 && payoutRatio < 50) strengths.push('Conservative payout ratio provides ample margin of safety');
  if (consecutiveYears >= 25) strengths.push('Recession-tested multi-decade track record of annual dividend raises');
  if (fcfPayoutRatio > 0 && fcfPayoutRatio <= 60) strengths.push('Dividends fully funded by organic free cash flow');
  if (profitMargin > 15) strengths.push('High operating margins support resilient shareholder cash returns');

  if (payoutRatio > 75) risks.push('Earnings payout ratio is elevated; vulnerable to profit contractions');
  if (debtToEquity > 1.5) risks.push('High leverage may constrain capital allocation during higher interest rate cycles');
  if (fcfPayoutRatio > 85) risks.push('Cash flow coverage is tight relative to capital expenditures');

  if (strengths.length === 0) strengths.push('Active shareholder capital return program in place');
  if (risks.length === 0) risks.push('Normal market & macroeconomic interest rate sensitivities apply');

  let verdict = 'The dividend appears highly resilient and supported by durable fundamentals.';
  if (rating === 'BORDERLINE') verdict = 'Dividend is reasonably supported, but payout coverage merits monitoring.';
  if (rating === 'UNSAFE' || rating === 'VERY_UNSAFE') verdict = 'Elevated payout or debt ratios signal heightened dividend risk during downturns.';

  return {
    score: normalizedScore,
    rating,
    payoutRatioPercent: payoutRatio,
    fcfPayoutRatioPercent: fcfPayoutRatio,
    consecutiveYearsGrowth: consecutiveYears,
    streakTitle,
    verdict,
    strengths,
    risks,
  };
}

/**
 * Generates synthetic but realistic multi-year historical dividend data for Recharts
 */
export function generateDividendHistory(
  symbol: string,
  currentAnnualDividend: number,
  currentPrice: number,
  cagr5Y: number,
  consecutiveYears: number,
  frequency: 'Quarterly' | 'Monthly' | 'Annual'
): { annualHistory: AnnualPayoutHistory[]; quarterlyHistory: QuarterlyPayoutRecord[] } {
  const currentYear = 2026;
  const startYear = 2020;
  const annualHistory: AnnualPayoutHistory[] = [];
  const quarterlyHistory: QuarterlyPayoutRecord[] = [];

  if (currentAnnualDividend <= 0) {
    return { annualHistory: [], quarterlyHistory: [] };
  }

  // Annual backwards calculation using CAGR with minor noise
  const yearlyPayouts: Record<number, number> = {};
  const growthFactor = 1 + (cagr5Y || 6) / 100;

  for (let year = currentYear; year >= startYear; year--) {
    const yearsAgo = currentYear - year;
    const basePayout = currentAnnualDividend / Math.pow(growthFactor, yearsAgo);
    yearlyPayouts[year] = Number(basePayout.toFixed(2));
  }

  // Populate Annual History
  for (let year = startYear; year <= currentYear; year++) {
    const payout = yearlyPayouts[year];
    const prevPayout = yearlyPayouts[year - 1] || payout * 0.94;
    const yoyGrowth = Number((((payout - prevPayout) / prevPayout) * 100).toFixed(1));
    const yearPrice = Number((currentPrice * (0.65 + ((year - startYear) / (currentYear - startYear)) * 0.35)).toFixed(2));
    const avgYield = Number(((payout / yearPrice) * 100).toFixed(2));

    annualHistory.push({
      year,
      totalPayout: payout,
      averageYield: avgYield,
      payoutRatio: Math.min(85, Math.max(15, Number((avgYield * 16.5).toFixed(1)))),
      yoyGrowthPercent: year === startYear ? Number(cagr5Y.toFixed(1)) : yoyGrowth,
      averageStockPrice: yearPrice,
    });
  }

  // Populate Quarterly History for last 3 years (2024, 2025, 2026)
  const quarters = [1, 2, 3, 4];
  for (let year = 2024; year <= currentYear; year++) {
    const annualAmount = yearlyPayouts[year] || currentAnnualDividend;
    const quarterlyBase = Number((annualAmount / 4).toFixed(3));

    for (const q of quarters) {
      if (year === currentYear && q > 3) continue; // Future unannounced Q4
      const monthOffset = (q - 1) * 3 + 2; // Feb, May, Aug, Nov
      const exDay = 10 + ((q * 4) % 15);
      const payDay = exDay + 14;

      const exDateStr = `${year}-${String(monthOffset).padStart(2, '0')}-${String(exDay).padStart(2, '0')}`;
      const payDateStr = `${year}-${String(monthOffset).padStart(2, '0')}-${String(payDay).padStart(2, '0')}`;

      quarterlyHistory.push({
        period: `Q${q} ${year}`,
        year,
        quarter: q,
        exDate: exDateStr,
        payDate: payDateStr,
        amount: quarterlyBase,
        type: 'Regular',
      });
    }
  }

  return { annualHistory, quarterlyHistory };
}

/**
 * Generates full dividend analytics for any stock summary
 */
export function getAssetDividendData(
  stock: StockSummary,
  holding?: { shares: number; averageEntryPrice: number; totalCost: number }
): TrackedAssetDividendData {
  const symbol = stock.symbol.toUpperCase();
  const known = KNOWN_PROFILES[symbol];

  // 1. Calculate Annual Dividend per Share
  let annualDividend = 0;
  if (known?.baseAnnualDividend !== undefined) {
    annualDividend = known.baseAnnualDividend;
  } else if (stock.dividendYield > 0) {
    annualDividend = Number(((stock.dividendYield / 100) * stock.price).toFixed(2));
  }

  // Recalculate precise forward yield based on current price
  const dividendYield = stock.price > 0 && annualDividend > 0
    ? Number(((annualDividend / stock.price) * 100).toFixed(2))
    : stock.dividendYield || 0;

  // 2. Payout Ratio calculation
  let payoutRatio = 0;
  if (stock.eps > 0 && annualDividend > 0) {
    payoutRatio = Number(((annualDividend / stock.eps) * 100).toFixed(1));
  } else if (annualDividend > 0) {
    payoutRatio = 42.0; // fallback standard estimation
  }

  // 3. FCF Payout Ratio
  let fcfPayoutRatio = 0;
  if (stock.freeCashFlow > 0 && annualDividend > 0 && stock.marketCap > 0) {
    const totalDividendsPaid = (annualDividend / stock.price) * stock.marketCap;
    fcfPayoutRatio = Number(((totalDividendsPaid / stock.freeCashFlow) * 100).toFixed(1));
  } else {
    fcfPayoutRatio = Math.max(10, Number((payoutRatio * 0.85).toFixed(1)));
  }

  // 4. Consecutive Years & Growth
  const consecutiveYearsGrowth = known?.consecutiveYearsGrowth ?? (dividendYield > 0 ? (dividendYield > 2 ? 12 : 5) : 0);
  const growthRate5Y = known?.recentCagr5Y ?? (dividendYield > 0 ? 6.5 : 0);
  const growthRate3Y = Number((growthRate5Y * 1.05).toFixed(1));
  const growthRate1Y = Number((growthRate5Y * 0.95).toFixed(1));
  const frequency = known?.frequency ?? 'Quarterly';
  const quarterlyPayout = Number((annualDividend / (frequency === 'Monthly' ? 12 : 4)).toFixed(3));

  // 5. Ex-date & Pay-date calculation
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 15);
  const daysUntilExDate = Math.max(1, Math.round((nextMonth.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  const nextExDate = nextMonth.toISOString().split('T')[0];
  const nextPayDate = new Date(nextMonth.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // 6. Safety Score
  const safety = calculateDividendSafety(
    payoutRatio,
    fcfPayoutRatio,
    stock.debtToEquity,
    consecutiveYearsGrowth,
    stock.profitMargin
  );

  // 7. Historical Series
  const { annualHistory, quarterlyHistory } = generateDividendHistory(
    symbol,
    annualDividend,
    stock.price,
    growthRate5Y,
    consecutiveYearsGrowth,
    frequency
  );

  // 8. Holding calculations (if provided)
  let sharesHeld = holding?.shares;
  let totalCost = holding?.totalCost;
  let averageEntryPrice = holding?.averageEntryPrice;
  let annualIncome: number | undefined;
  let monthlyIncome: number | undefined;
  let yieldOnCost: number | undefined;

  if (sharesHeld && sharesHeld > 0) {
    annualIncome = Number((sharesHeld * annualDividend).toFixed(2));
    monthlyIncome = Number((annualIncome / 12).toFixed(2));
    if (averageEntryPrice && averageEntryPrice > 0) {
      yieldOnCost = Number(((annualDividend / averageEntryPrice) * 100).toFixed(2));
    }
  }

  return {
    symbol,
    name: stock.name,
    sector: stock.sector,
    currency: stock.currency || 'USD',
    currentPrice: stock.price,
    annualDividend,
    dividendYield,
    payoutRatio,
    fcfPayoutRatio,
    frequency,
    quarterlyPayout,
    consecutiveYearsGrowth,
    growthRate1Y,
    growthRate3Y,
    growthRate5Y,
    nextExDate,
    nextPayDate,
    daysUntilExDate,
    safety,
    annualHistory,
    quarterlyHistory,
    sharesHeld,
    totalCost,
    averageEntryPrice,
    annualIncome,
    monthlyIncome,
    yieldOnCost,
  };
}

/**
 * Aggregates dividend metrics across user's entire portfolio
 */
export function getPortfolioDividendAggregation(
  positions: Array<{ symbol: string; shares: number; averageEntryPrice: number; totalCost: number; stockName: string }>,
  stocksCatalog: StockSummary[]
): PortfolioDividendAggregation {
  let totalPortfolioValue = 0;
  let totalCostBasis = 0;
  let totalAnnualIncome = 0;
  let dividendPayingCount = 0;

  // Monthly cash flow buckets 0-11
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyBuckets: Array<{
    month: string;
    monthIndex: number;
    amount: number;
    payers: Array<{ symbol: string; amount: number }>;
  }> = monthNames.map((month, idx) => ({
    month,
    monthIndex: idx,
    amount: 0,
    payers: [],
  }));

  positions.forEach((pos) => {
    const stock = stocksCatalog.find((s) => s.symbol.toUpperCase() === pos.symbol.toUpperCase());
    const price = stock ? stock.price : pos.averageEntryPrice;
    const value = pos.shares * price;
    totalPortfolioValue += value;
    totalCostBasis += pos.totalCost || pos.shares * pos.averageEntryPrice;

    if (stock) {
      const data = getAssetDividendData(stock, pos);
      if (data.annualDividend > 0) {
        dividendPayingCount++;
        const income = pos.shares * data.annualDividend;
        totalAnnualIncome += income;

        // Schedule payouts across quarters based on typical cycles (Feb/May/Aug/Nov or Mar/Jun/Sep/Dec)
        const cycle = pos.symbol.charCodeAt(0) % 3; // 0, 1, or 2 offset
        const payMonths = [cycle + 1, cycle + 4, cycle + 7, cycle + 10].map((m) => m % 12);
        const perPayout = income / payMonths.length;

        payMonths.forEach((mIdx) => {
          monthlyBuckets[mIdx].amount += perPayout;
          monthlyBuckets[mIdx].payers.push({
            symbol: pos.symbol,
            amount: Number(perPayout.toFixed(2)),
          });
        });
      }
    }
  });

  // Round amounts
  monthlyBuckets.forEach((b) => {
    b.amount = Number(b.amount.toFixed(2));
  });

  const portfolioWeightedYield = totalPortfolioValue > 0
    ? Number(((totalAnnualIncome / totalPortfolioValue) * 100).toFixed(2))
    : 0;

  const portfolioWeightedYieldOnCost = totalCostBasis > 0
    ? Number(((totalAnnualIncome / totalCostBasis) * 100).toFixed(2))
    : 0;

  return {
    totalPortfolioValue: Number(totalPortfolioValue.toFixed(2)),
    totalAnnualIncome: Number(totalAnnualIncome.toFixed(2)),
    portfolioWeightedYield,
    portfolioWeightedYieldOnCost,
    monthlyAverageIncome: Number((totalAnnualIncome / 12).toFixed(2)),
    dividendPayingPositionsCount: dividendPayingCount,
    totalPositionsCount: positions.length,
    monthlyCashFlow: monthlyBuckets,
  };
}

/**
 * Simulates DRIP (Dividend Reinvestment Plan) compounding growth over 1 to 20 years
 */
export function simulateDripCompounding(
  initialCapital: number = 10000,
  monthlyContribution: number = 250,
  initialYieldPercent: number = 3.5,
  dividendGrowthRatePercent: number = 6.0,
  priceAppreciationPercent: number = 5.0,
  years: number = 10
): DripSimulationPoint[] {
  const points: DripSimulationPoint[] = [];

  let withDripValue = initialCapital;
  let withoutDripValue = initialCapital;
  let cumulativeDividendsWithDrip = 0;
  let cumulativeDividendsWithoutDrip = 0;
  let totalContributed = initialCapital;

  let currentYieldRate = initialYieldPercent / 100;
  const capitalGainRate = priceAppreciationPercent / 100;
  const divGrowthRate = dividendGrowthRatePercent / 100;

  // Year 0 starting point
  points.push({
    year: 0,
    age: 0,
    portfolioValueWithDrip: Math.round(initialCapital),
    portfolioValueWithoutDrip: Math.round(initialCapital),
    cumulativeDividendsReceived: 0,
    annualDividendIncomeWithDrip: Math.round(initialCapital * currentYieldRate),
    annualDividendIncomeWithoutDrip: Math.round(initialCapital * currentYieldRate),
    totalContributedCapital: Math.round(totalContributed),
  });

  for (let yr = 1; yr <= years; yr++) {
    const annualAddition = monthlyContribution * 12;
    totalContributed += annualAddition;

    // Yield on existing capital grows with dividend growth rate
    currentYieldRate = currentYieldRate * (1 + divGrowthRate);

    // 1. WITHOUT DRIP:
    // Capital gains apply to principal + additions. Dividends paid in cash (not reinvested)
    const annualDivNoDrip = withoutDripValue * currentYieldRate;
    cumulativeDividendsWithoutDrip += annualDivNoDrip;
    withoutDripValue = withoutDripValue * (1 + capitalGainRate) + annualAddition;

    // 2. WITH DRIP:
    // Both capital gains AND reinvested dividends compound together
    const annualDivWithDrip = withDripValue * currentYieldRate;
    cumulativeDividendsWithDrip += annualDivWithDrip;
    withDripValue = withDripValue * (1 + capitalGainRate) + annualAddition + annualDivWithDrip;

    points.push({
      year: yr,
      age: yr,
      portfolioValueWithDrip: Math.round(withDripValue),
      portfolioValueWithoutDrip: Math.round(withoutDripValue),
      cumulativeDividendsReceived: Math.round(cumulativeDividendsWithDrip),
      annualDividendIncomeWithDrip: Math.round(annualDivWithDrip),
      annualDividendIncomeWithoutDrip: Math.round(annualDivNoDrip),
      totalContributedCapital: Math.round(totalContributed),
    });
  }

  return points;
}
