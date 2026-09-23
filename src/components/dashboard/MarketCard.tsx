import React from 'react';
import { Sparkline } from '../common/Sparkline';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface MarketCardProps {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  sparklineData?: number[];
  timestamp?: string;
  marketStatus?: string;
  isSelected?: boolean;
  onClick?: () => void;
}

export const MarketCard: React.FC<MarketCardProps> = ({
  symbol,
  name,
  price: rawPrice,
  change: rawChange,
  changePercent: rawChangePercent,
  sparklineData,
  timestamp = 'NSE LIVE',
  marketStatus,
  isSelected = false,
  onClick,
}) => {
  const price = typeof rawPrice === 'number' && !isNaN(rawPrice) ? rawPrice : 0;
  const change = typeof rawChange === 'number' && !isNaN(rawChange) ? rawChange : 0;
  const changePercent = typeof rawChangePercent === 'number' && !isNaN(rawChangePercent) ? rawChangePercent : 0;
  const isPositive = changePercent >= 0;

  // Fallback synthetic sparkline if no history supplied
  const points =
    sparklineData && sparklineData.length > 2
      ? sparklineData
      : [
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
      className={`group relative bg-[#11161E] hover:bg-[#161D27] border rounded-xl p-3.5 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:scale-[1.015] hover:shadow-lg hover:shadow-black/40 ${
        isSelected
          ? 'border-[#3B82F6] bg-[#161D27] shadow-md shadow-blue-500/10 ring-1 ring-[#3B82F6]/50'
          : 'border-[#202833] hover:border-[#3B82F6]/50'
      }`}
    >
      {/* Top Row: Symbol, Company Name & Change % Badge */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm font-mono text-[#F5F7FA] group-hover:text-[#3B82F6] transition-colors">
              {symbol}
            </span>
            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />}
          </div>
          <p className="text-[11px] text-[#9AA4B2] truncate max-w-[130px] sm:max-w-[150px]">
            {name}
          </p>
        </div>

        <span
          className={`text-[11px] font-bold font-mono px-1.5 py-0.5 rounded flex items-center gap-0.5 shrink-0 ${
            isPositive
              ? 'text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20'
              : 'text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/20'
          }`}
        >
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {isPositive ? '+' : ''}
          {changePercent.toFixed(2)}%
        </span>
      </div>

      {/* Middle Row: Current Price & Absolute Change */}
      <div className="my-1 flex items-baseline justify-between gap-2 font-tabular">
        <span className="text-lg font-bold font-mono text-[#F5F7FA] tracking-tight">
          ₹{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span
          className={`text-[11px] font-mono font-semibold ${
            isPositive ? 'text-[#22C55E]' : 'text-[#EF4444]'
          }`}
        >
          {isPositive ? '+' : ''}₹{Math.abs(change).toFixed(2)}
        </span>
      </div>

      {/* Bottom Row: Market Status / Timestamp & Sparkline */}
      <div className="mt-2 pt-2 border-t border-[#202833] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] text-[#667085] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          <span>{marketStatus || timestamp}</span>
        </div>
        <div className="w-20 h-6 flex items-center justify-end">
          <Sparkline
            data={points}
            width={80}
            height={24}
            isPositive={isPositive}
            strokeWidth={1.5}
          />
        </div>
      </div>
    </div>
  );
};
