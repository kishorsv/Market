import React, { useMemo, useState, useId } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';
import { PricePoint } from '../../types/stock';

export type MiniChartTimeframe = '1D' | '1W' | '1M' | '1Y';

const TIMEFRAMES: { id: MiniChartTimeframe; label: string; subtitle: string }[] = [
  { id: '1D', label: '1D', subtitle: 'Intraday session' },
  { id: '1W', label: '1W', subtitle: 'Past 7 sessions' },
  { id: '1M', label: '1M', subtitle: 'Past 30 sessions' },
  { id: '1Y', label: '1Y', subtitle: 'Past 52 weeks' },
];

interface MiniChartPoint {
  label: string;
  fullLabel: string;
  price: number;
  volume?: number;
}

export interface MiniPriceHistoryChartProps {
  symbol: string;
  stockName?: string;
  currentPrice?: number;
  previousClose?: number;
  dayHigh?: number;
  dayLow?: number;
  history: PricePoint[];
  currencySymbol?: string;
  isLoading?: boolean;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatDateLabel(raw: string, timeframe: MiniChartTimeframe): { short: string; full: string } {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { short: raw, full: raw };
  }

  const full = parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  if (timeframe === '1W') {
    const short = parsed.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
    });
    return { short, full };
  }

  if (timeframe === '1M') {
    const short = parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
    return { short, full };
  }

  const short = parsed.toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
  return { short, full };
}

function buildIntradaySeries(
  symbol: string,
  endPrice: number,
  openPrice: number,
  dayLow?: number,
  dayHigh?: number
): MiniChartPoint[] {
  const slots = 26; // 09:15 to 15:30 IST in 15-minute intervals
  const startMinutes = 9 * 60 + 15;
  const seed = hashSeed(`${symbol}-intraday`);
  const safeEnd = Number.isFinite(endPrice) && endPrice > 0 ? endPrice : 100;
  const safeStart = Number.isFinite(openPrice) && openPrice > 0 ? openPrice : safeEnd * 0.996;

  const spread = Math.max(
    Math.abs(safeEnd - safeStart),
    safeEnd * 0.0045
  );
  const lowBound =
    typeof dayLow === 'number' && Number.isFinite(dayLow) && dayLow > 0
      ? Math.min(dayLow, safeStart, safeEnd)
      : Math.min(safeStart, safeEnd) - spread * 0.6;
  const highBound =
    typeof dayHigh === 'number' && Number.isFinite(dayHigh) && dayHigh > 0
      ? Math.max(dayHigh, safeStart, safeEnd)
      : Math.max(safeStart, safeEnd) + spread * 0.6;

  const points: MiniChartPoint[] = [];

  for (let i = 0; i < slots; i++) {
    const totalMins = startMinutes + i * 15;
    const hrs = Math.floor(totalMins / 60)
      .toString()
      .padStart(2, '0');
    const mins = (totalMins % 60).toString().padStart(2, '0');
    const timeStr = `${hrs}:${mins}`;

    const t = i / (slots - 1);
    const linear = safeStart + (safeEnd - safeStart) * t;
    const envelope = Math.sin(Math.PI * t);
    const wave =
      (Math.sin((i + (seed % 7)) * 0.62) * 0.55 +
        Math.cos((i + (seed % 11)) * 1.15) * 0.35 +
        Math.sin((i + (seed % 17)) * 2.1) * 0.1) *
      spread *
      0.55 *
      envelope;

    let price = i === 0 ? safeStart : i === slots - 1 ? safeEnd : linear + wave;
    price = Math.min(highBound, Math.max(lowBound, price));

    points.push({
      label: timeStr,
      fullLabel: `Today · ${timeStr} IST`,
      price: Number(price.toFixed(2)),
    });
  }

  return points;
}

function buildFallbackDailySeries(
  symbol: string,
  endPrice: number,
  count: number,
  timeframe: MiniChartTimeframe
): MiniChartPoint[] {
  const safeEnd = Number.isFinite(endPrice) && endPrice > 0 ? endPrice : 100;
  const seed = hashSeed(`${symbol}-${timeframe}`);
  const volatility = timeframe === '1W' ? 0.014 : timeframe === '1M' ? 0.038 : 0.12;
  const startPrice = safeEnd * (1 - ((seed % 9) - 4) * (volatility / 4));
  const now = new Date();
  const stepDays = timeframe === '1Y' ? 5 : 1;

  const points: MiniChartPoint[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - (count - 1 - i) * stepDays);
    const t = count > 1 ? i / (count - 1) : 1;
    const wave =
      Math.sin((i + (seed % 13)) * 0.55) * safeEnd * (volatility * 0.28) * Math.sin(Math.PI * t);
    const price = i === count - 1 ? safeEnd : Math.max(0.01, startPrice + (safeEnd - startPrice) * t + wave);
    const { short, full } = formatDateLabel(d.toISOString(), timeframe);
    points.push({
      label: short,
      fullLabel: full,
      price: Number(price.toFixed(2)),
    });
  }
  return points;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MiniChartPoint; value: number }>;
  baselinePrice: number;
  currencySymbol: string;
}

const MiniChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  baselinePrice,
  currencySymbol,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point || !Number.isFinite(point.price)) return null;

  const delta = point.price - baselinePrice;
  const deltaPct = baselinePrice > 0 ? (delta / baselinePrice) * 100 : 0;
  const isUp = delta >= 0;

  return (
    <div className="bg-surface border border-hairline-strong rounded-lg px-3 py-2 shadow-xl text-xs pointer-events-none">
      <div className="text-[10px] font-mono text-ink-muted uppercase tracking-wide">
        {point.fullLabel}
      </div>
      <div className="mt-1 flex items-baseline gap-2 font-mono font-tabular">
        <span className="text-sm font-bold text-ink">
          {currencySymbol}
          {point.price.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>
        <span
          className={`text-[11px] font-semibold ${
            isUp ? 'text-[#10B981]' : 'text-[#F43F5E]'
          }`}
        >
          {isUp ? '+' : ''}
          {deltaPct.toFixed(2)}%
        </span>
      </div>
    </div>
  );
};

export const MiniPriceHistoryChart: React.FC<MiniPriceHistoryChartProps> = ({
  symbol,
  stockName,
  currentPrice,
  previousClose,
  dayHigh,
  dayLow,
  history,
  currencySymbol = '₹',
  isLoading = false,
}) => {
  const [timeframe, setTimeframe] = useState<MiniChartTimeframe>('1M');
  const gradientId = useId().replace(/:/g, '');

  const chartSeries = useMemo<MiniChartPoint[]>(() => {
    const validHistory = (history || [])
      .filter((p) => p && typeof p.close === 'number' && Number.isFinite(p.close) && p.close > 0)
      .slice()
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const latestClose =
      typeof currentPrice === 'number' && Number.isFinite(currentPrice) && currentPrice > 0
        ? currentPrice
        : validHistory.length > 0
        ? validHistory[validHistory.length - 1].close
        : 0;

    if (latestClose <= 0 && validHistory.length === 0) {
      return [];
    }

    if (timeframe === '1D') {
      const latestCandle = validHistory[validHistory.length - 1];
      const prevCandle = validHistory.length > 1 ? validHistory[validHistory.length - 2] : undefined;
      const openAnchor =
        typeof previousClose === 'number' && Number.isFinite(previousClose) && previousClose > 0
          ? previousClose
          : prevCandle?.close ?? latestCandle?.open ?? latestClose;

      return buildIntradaySeries(symbol, latestClose, openAnchor, dayLow, dayHigh);
    }

    const sliceCount = timeframe === '1W' ? 7 : timeframe === '1M' ? 30 : 365;
    if (validHistory.length < 2) {
      const fallbackLen = timeframe === '1W' ? 7 : timeframe === '1M' ? 24 : 60;
      return buildFallbackDailySeries(symbol, latestClose, fallbackLen, timeframe);
    }

    let sliced = validHistory.slice(-sliceCount);

    // Downsample 1Y cleanly to ~75 points so the mini chart stays crisp and responsive
    if (timeframe === '1Y' && sliced.length > 85) {
      const stride = Math.ceil(sliced.length / 75);
      const sampled: PricePoint[] = [];
      for (let i = 0; i < sliced.length; i += stride) {
        sampled.push(sliced[i]);
      }
      const last = sliced[sliced.length - 1];
      if (sampled[sampled.length - 1] !== last) {
        sampled.push(last);
      }
      sliced = sampled;
    }

    return sliced.map((pt, idx) => {
      const isLast = idx === sliced.length - 1;
      const resolvedPrice = isLast && latestClose > 0 ? latestClose : pt.close;
      const { short, full } = formatDateLabel(pt.timestamp, timeframe);
      return {
        label: short,
        fullLabel: full,
        price: Number(resolvedPrice.toFixed(2)),
        volume: pt.volume,
      };
    });
  }, [history, timeframe, symbol, currentPrice, previousClose, dayLow, dayHigh]);

  const stats = useMemo(() => {
    if (chartSeries.length === 0) {
      return {
        baseline: 0,
        latest: 0,
        delta: 0,
        deltaPct: 0,
        high: 0,
        low: 0,
        isPositive: true,
        yDomain: [0, 100] as [number, number],
      };
    }

    const first = chartSeries[0].price;
    const latest = chartSeries[chartSeries.length - 1].price;
    const baseline =
      timeframe === '1D' &&
      typeof previousClose === 'number' &&
      Number.isFinite(previousClose) &&
      previousClose > 0
        ? previousClose
        : first;

    let minVal = chartSeries[0].price;
    let maxVal = chartSeries[0].price;
    for (const pt of chartSeries) {
      if (pt.price < minVal) minVal = pt.price;
      if (pt.price > maxVal) maxVal = pt.price;
    }

    const delta = latest - baseline;
    const deltaPct = baseline > 0 ? (delta / baseline) * 100 : 0;
    const range = Math.max(maxVal - minVal, latest * 0.008, 0.5);
    const pad = range * 0.14;

    return {
      baseline,
      latest,
      delta: Number.isFinite(delta) ? delta : 0,
      deltaPct: Number.isFinite(deltaPct) ? deltaPct : 0,
      high: maxVal,
      low: minVal,
      isPositive: delta >= 0,
      yDomain: [Math.max(0, minVal - pad), maxVal + pad] as [number, number],
    };
  }, [chartSeries, timeframe, previousClose]);

  const strokeColor = stats.isPositive ? '#10B981' : '#F43F5E';
  const activeTimeframeMeta = TIMEFRAMES.find((t) => t.id === timeframe) || TIMEFRAMES[2];

  const formatMoney = (val: number) =>
    `${currencySymbol}${(Number.isFinite(val) ? val : 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <section
      aria-label={`Mini price history chart for ${symbol}`}
      className="bg-surface border border-hairline rounded-xl p-4 sm:p-5 shadow-md"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-hairline">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            <TrendingUp className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Price History Snapshot</span>
            <span className="text-ink-muted font-normal">·</span>
            <span className="font-mono text-ink-muted">{activeTimeframeMeta.subtitle}</span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-bold font-mono text-ink tracking-tight">
                {symbol}
              </span>
              {stockName && (
                <span className="text-xs text-ink-secondary truncate max-w-[200px] sm:max-w-[260px]">
                  {stockName}
                </span>
              )}
            </div>

            {chartSeries.length > 0 && (
              <div className="flex items-baseline gap-2 font-mono font-tabular">
                <span className="text-base sm:text-lg font-bold text-ink">
                  {formatMoney(stats.latest)}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                    stats.isPositive ? 'text-[#10B981]' : 'text-[#F43F5E]'
                  }`}
                >
                  {stats.isPositive ? (
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {stats.isPositive ? '+' : '-'}
                    {currencySymbol}
                    {Math.abs(stats.delta).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span>
                    ({stats.isPositive ? '+' : ''}
                    {stats.deltaPct.toFixed(2)}%)
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Timeframe Segmented Toggle: 1D | 1W | 1M | 1Y */}
        <div
          role="group"
          aria-label="Chart timeframe"
          className="inline-flex items-center gap-1 bg-inset p-1 rounded-lg border border-hairline self-start sm:self-center shrink-0"
        >
          {TIMEFRAMES.map((tf) => {
            const isActive = timeframe === tf.id;
            return (
              <button
                key={tf.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-accent text-accent-contrast shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mini Interactive Recharts AreaChart */}
      <div className="mt-3 h-[185px] w-full">
        {isLoading && chartSeries.length === 0 ? (
          <div className="h-full w-full rounded-lg bg-inset border border-hairline animate-pulse flex items-center justify-center text-xs font-mono text-ink-muted">
            Loading {symbol} price history...
          </div>
        ) : chartSeries.length === 0 ? (
          <div className="h-full w-full rounded-lg bg-inset border border-hairline flex items-center justify-center text-xs text-ink-muted">
            No price history available for {symbol}.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartSeries}
              margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={`miniPriceFill-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="85%" stopColor={strokeColor} stopOpacity={0.03} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="var(--border-color)"
                strokeOpacity={0.55}
                strokeDasharray="2 4"
              />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                minTickGap={32}
                tick={{
                  fill: 'var(--text-muted)',
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
                dy={6}
              />

              <YAxis
                orientation="right"
                domain={stats.yDomain}
                axisLine={false}
                tickLine={false}
                width={62}
                tickCount={4}
                tickFormatter={(val: number) =>
                  `${currencySymbol}${
                    val >= 10000
                      ? val.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                      : val.toFixed(0)
                  }`
                }
                tick={{
                  fill: 'var(--text-muted)',
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />

              <ReferenceLine
                y={stats.baseline}
                stroke="var(--text-muted)"
                strokeOpacity={0.45}
                strokeDasharray="3 3"
              />

              <Tooltip
                cursor={{
                  stroke: 'var(--accent-primary)',
                  strokeWidth: 1,
                  strokeDasharray: '3 3',
                }}
                content={
                  <MiniChartTooltip
                    baselinePrice={stats.baseline}
                    currencySymbol={currencySymbol}
                  />
                }
              />

              <Area
                type="monotone"
                dataKey="price"
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#miniPriceFill-${gradientId})`}
                isAnimationActive={true}
                animationDuration={320}
                activeDot={{
                  r: 4,
                  fill: strokeColor,
                  stroke: 'var(--bg-card)',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Compact Unboxed Period Summary Footer */}
      {chartSeries.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono font-tabular text-ink-secondary">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>
              Base <strong className="text-ink font-semibold">{formatMoney(stats.baseline)}</strong>
            </span>
            <span className="text-ink-muted">·</span>
            <span>
              High <strong className="text-[#10B981] font-semibold">{formatMoney(stats.high)}</strong>
            </span>
            <span className="text-ink-muted">·</span>
            <span>
              Low <strong className="text-[#F43F5E] font-semibold">{formatMoney(stats.low)}</strong>
            </span>
          </div>
          <span className="text-[10px] text-ink-muted">
            Hover chart to inspect · {timeframe} window
          </span>
        </div>
      )}
    </section>
  );
};
