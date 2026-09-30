import React from 'react';

export const SkeletonBox: React.FC<{ className?: string; height?: string | number; width?: string | number }> = ({
  className = '',
  height,
  width,
}) => {
  return (
    <div
      style={{ height, width }}
      className={`skeleton-shimmer rounded-lg bg-[#11161E] border border-white/[0.05] ${className}`}
    />
  );
};

export const MarketCardSkeleton: React.FC = () => {
  return (
    <div className="bg-[#10141E] border border-white/[0.06] rounded-xl p-3.5 space-y-3 skeleton-shimmer">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="w-16 h-4 bg-white/[0.07] rounded" />
          <div className="w-24 h-3 bg-white/[0.04] rounded" />
        </div>
        <div className="w-12 h-5 bg-white/[0.06] rounded" />
      </div>
      <div className="w-28 h-6 bg-white/[0.08] rounded" />
      <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between">
        <div className="w-14 h-3 bg-white/[0.05] rounded" />
        <div className="w-16 h-5 bg-white/[0.05] rounded" />
      </div>
    </div>
  );
};

export const ChartSkeleton: React.FC<{ height?: number }> = ({ height = 400 }) => {
  return (
    <div
      style={{ height }}
      className="w-full bg-[#10141E] border border-white/[0.06] rounded-xl p-5 skeleton-shimmer flex flex-col justify-between"
    >
      <div className="flex items-center justify-between border-b border-white/[0.05] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white/[0.06]" />
          <div className="space-y-1.5">
            <div className="w-28 h-5 bg-white/[0.08] rounded" />
            <div className="w-40 h-3 bg-white/[0.04] rounded" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="w-16 h-7 bg-white/[0.05] rounded" />
          <div className="w-16 h-7 bg-white/[0.05] rounded" />
          <div className="w-16 h-7 bg-white/[0.05] rounded" />
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full h-48 border-b border-l border-white/[0.08] relative overflow-hidden flex items-end px-4 gap-4">
          <div className="w-1/6 h-28 bg-white/[0.03] rounded-t" />
          <div className="w-1/6 h-36 bg-white/[0.04] rounded-t" />
          <div className="w-1/6 h-20 bg-white/[0.03] rounded-t" />
          <div className="w-1/6 h-44 bg-white/[0.05] rounded-t" />
          <div className="w-1/6 h-32 bg-white/[0.04] rounded-t" />
          <div className="w-1/6 h-40 bg-white/[0.05] rounded-t" />
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-3 border-t border-white/[0.05]">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-10 bg-white/[0.04] rounded p-2 space-y-1">
            <div className="w-10 h-2 bg-white/[0.05] rounded" />
            <div className="w-14 h-3 bg-white/[0.07] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="w-full bg-[#10141E] border border-white/[0.06] rounded-xl overflow-hidden skeleton-shimmer">
      <div className="h-11 bg-white/[0.03] border-b border-white/[0.06] flex items-center px-4 gap-4">
        <div className="w-1/4 h-3 bg-white/[0.06] rounded" />
        <div className="w-1/4 h-3 bg-white/[0.06] rounded" />
        <div className="w-1/4 h-3 bg-white/[0.06] rounded" />
        <div className="w-1/4 h-3 bg-white/[0.06] rounded" />
      </div>
      <div className="divide-y divide-white/[0.04]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 flex items-center px-4 gap-4">
            <div className="w-1/4 h-4 bg-white/[0.05] rounded" />
            <div className="w-1/4 h-4 bg-white/[0.04] rounded" />
            <div className="w-1/4 h-4 bg-white/[0.05] rounded" />
            <div className="w-1/4 h-4 bg-white/[0.04] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};
