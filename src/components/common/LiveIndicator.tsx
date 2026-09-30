import React from 'react';

export type LiveStatus = 'live' | 'reconnecting' | 'offline';

interface LiveIndicatorProps {
  status?: LiveStatus;
  label?: string;
  className?: string;
}

export const LiveIndicator: React.FC<LiveIndicatorProps> = ({
  status = 'live',
  label,
  className = '',
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'live':
        return {
          text: label || 'LIVE',
          dotColor: 'bg-emerald-400',
          ringColor: 'bg-emerald-400/30',
          textColor: 'text-emerald-400',
          badgeBg: 'bg-emerald-500/10 border-emerald-500/25',
        };
      case 'reconnecting':
        return {
          text: label || 'RECONNECTING',
          dotColor: 'bg-amber-400',
          ringColor: 'bg-amber-400/30',
          textColor: 'text-amber-400',
          badgeBg: 'bg-amber-500/10 border-amber-500/25',
        };
      case 'offline':
        return {
          text: label || 'OFFLINE',
          dotColor: 'bg-rose-400',
          ringColor: 'bg-rose-400/30',
          textColor: 'text-rose-400',
          badgeBg: 'bg-rose-500/10 border-rose-500/25',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div
      className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold tracking-wider select-none ${config.badgeBg} ${className}`}
    >
      <span className="relative flex h-2 w-2">
        {status === 'live' && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ringColor}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dotColor}`} />
      </span>
      <span className={config.textColor}>{config.text}</span>
    </div>
  );
};

export default LiveIndicator;
