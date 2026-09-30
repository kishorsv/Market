import React from 'react';

interface DataFlowStreamProps {
  fromLabel?: string;
  toLabel?: string;
  rate?: string;
  direction?: 'horizontal' | 'vertical';
  className?: string;
}

export const DataFlowStream: React.FC<DataFlowStreamProps> = ({
  fromLabel = 'FEED',
  toLabel = 'ENGINE',
  rate = '1.2M/s',
  direction = 'horizontal',
  className = '',
}) => {
  if (direction === 'vertical') {
    return (
      <div className={`flex flex-col items-center justify-center my-2 ${className}`}>
        <div className="w-0.5 h-8 bg-gradient-to-b from-blue-500/40 via-cyan-400 to-indigo-500/40 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-3 bg-white rounded-full blur-[1px] animate-stream-move" />
        </div>
      </div>
    );
  }

  return (
    <div className={`hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0B0F17]/70 border border-white/[0.06] text-[11px] font-mono select-none ${className}`}>
      <span className="text-slate-400 font-semibold">{fromLabel}</span>
      
      {/* Animated Conduit */}
      <div className="w-20 h-1.5 bg-white/[0.06] rounded-full relative overflow-hidden flex items-center">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-500 opacity-60" />
        <div className="w-4 h-full bg-white rounded-full blur-[2px] animate-stream-move" />
      </div>

      <span className="text-cyan-400 font-bold">{rate}</span>
      <span className="text-slate-400 font-semibold">→ {toLabel}</span>
    </div>
  );
};

export default DataFlowStream;
