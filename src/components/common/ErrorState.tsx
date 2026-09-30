import React from 'react';
import { AlertTriangle, RefreshCw, ArrowLeft, WifiOff, ServerCrash, ShieldAlert } from 'lucide-react';

export type ErrorType = 'network' | 'market_api' | 'no_data' | 'server' | 'generic';

interface ErrorStateProps {
  type?: ErrorType;
  title?: string;
  message?: string;
  onRetry?: () => void;
  onRefresh?: () => void;
  onBack?: () => void;
  className?: string;
  compact?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  type = 'generic',
  title,
  message,
  onRetry,
  onRefresh,
  onBack,
  className = '',
  compact = false,
}) => {
  const getIcon = () => {
    switch (type) {
      case 'network':
        return <WifiOff className="w-8 h-8 text-amber-400" />;
      case 'market_api':
        return <AlertTriangle className="w-8 h-8 text-rose-400" />;
      case 'server':
        return <ServerCrash className="w-8 h-8 text-rose-400" />;
      case 'no_data':
        return <ShieldAlert className="w-8 h-8 text-blue-400" />;
      default:
        return <AlertTriangle className="w-8 h-8 text-amber-400" />;
    }
  };

  const defaultTitles: Record<ErrorType, string> = {
    network: 'Connection Stream Interrupted',
    market_api: 'Market Data Feed Temporarily Unavailable',
    no_data: 'No Market Records Found',
    server: 'Internal Analytics Service Error',
    generic: 'Temporary Market Gateway Disruption',
  };

  const defaultMessages: Record<ErrorType, string> = {
    network: 'Unable to reach the live feed gateway. Please verify your connection or retry.',
    market_api: 'The upstream exchange tick provider is currently renewing quotes or outside session hours.',
    no_data: 'No securities or order book levels matched your current parameters.',
    server: 'Our institutional quantitative engine encountered a momentary fault. Telemetry has been recorded.',
    generic: 'The requested financial analytics view could not be rendered at this moment.',
  };

  if (compact) {
    return (
      <div className={`p-4 rounded-xl bg-[#141824] border border-rose-500/20 text-xs flex items-center justify-between gap-3 ${className}`}>
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-slate-300 font-medium">{title || defaultTitles[type]}</span>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-mono text-[11px] font-semibold border border-rose-500/30 transition-colors shrink-0"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full p-8 sm:p-12 rounded-2xl bg-[#0E131F]/90 border border-white/[0.08] text-center shadow-xl backdrop-blur-md max-w-lg mx-auto ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-4 shadow-inner">
        {getIcon()}
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
        {title || defaultTitles[type]}
      </h3>

      <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
        {message || defaultMessages[type]}
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs flex items-center gap-2 shadow-md shadow-blue-500/25 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 font-medium text-xs border border-white/[0.08] transition-colors"
          >
            <span>Refresh View</span>
          </button>
        )}

        {onBack && (
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-transparent hover:bg-white/[0.04] text-slate-400 hover:text-white font-medium text-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;
