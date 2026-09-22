import React from 'react';
import { Sparkline } from '../common/Sparkline';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface MarketCardProps {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  sparklineData?: number[];
  timestamp?: string;
  isSelected?: boolean;
  onClick?: () => void;
}

export const MarketCard: React.FC<MarketCardProps> = ({
  symbol,
  name,
  price,
  change,
  changePercent,
  sparklineData,
  timestamp = 'Realtime Live',
  isSelected = false,
  onClick,
}) => {
  const isPositive = changePercent >= 0;

  // Fallback synthetic sparkline if no history supplied
  const points = sparklineData && sparklineData.length > 2 ? sparklineData : [
    price * (1 - (changePercent / 100) * 0.9),
    price * (1 - (changePercent / 100) * 0.5),
    price * (1 - (changePercent / 100) * 0.7),
    price * (1 - (changePercent / 100) * 0.2),
    price * (1 - (changePercent / 100) * 0.4),
    price,
  ];

  return (
    <div
      onClick={onClick}
      className={`group relative bg-[#121520] hover:bg-[#161a27] border rounded-xl p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
        isSelected
          ? 'border-blue-500/60 bg-[#161a29] shadow-lg shadow-blue-500/10'
          : 'border-[#222738] hover:border-[#2f364c]'
      }`}
    >
      {/* Top: Symbol & Name */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm font-mono text-white group-hover:text-blue-400 transition-colors">
              {symbol}
            </span>
            {isSelected && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            )}
          </div>
          <p className="text-[11px] text-neutral-400 truncate max-w-[130px] sm:max-w-[150px]">
            {name}
          </p>
        </div>

        <span className={`text-[11px] font-bold font-mono px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
          isPositive
            ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
            : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
        }`}>
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {isPositive ? '+' : ''}{changePercent.toFixed(2)}%
        </span>
      </div>

      {/* Middle: Current Price & absolute change */}
      <div className="my-1 flex items-baseline justify-between gap-2 font-tabular">
        <span className="text-lg font-bold font-mono text-white tracking-tight">
          ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={`text-[11px] font-mono font-semibold ${
          isPositive ? 'text-emerald-400' : 'text-rose-400'
        }`}>
          {isPositive ? '+' : ''}${Math.abs(change).toFixed(2)}
        </span>
      </div>

      {/* Bottom: Subtle Mini Sparkline + Timestamp */}
      <div className="mt-2 pt-2 border-t border-[#1c202e] flex items-center justify-between gap-2">
        <span className="text-[10px] text-neutral-500 font-mono">
          {timestamp}
        </span>
        <div className="w-20 h-7 flex items-center justify-end">
          <Sparkline
            data={points}
            width={80}
            height={26}
            isPositive={isPositive}
            strokeWidth={1.5}
          />
        </div>
      </div>
    </div>
  );
};
