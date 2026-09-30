import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Activity, Cpu, CheckCircle2 } from 'lucide-react';

interface MarketLoadingScreenProps {
  onComplete?: () => void;
  durationMs?: number;
}

export const MarketLoadingScreen: React.FC<MarketLoadingScreenProps> = ({
  onComplete,
  durationMs = 1800,
}) => {
  const [stage, setStage] = useState<number>(0);

  const stages = [
    { label: 'INGESTING EXCHANGE FEEDS', icon: Activity, color: '#3B82F6' },
    { label: 'CALCULATING GREEKS & RISK VECTORS', icon: Cpu, color: '#8B5CF6' },
    { label: 'SYNCHRONIZING TERMINAL', icon: CheckCircle2, color: '#10B981' },
  ];

  useEffect(() => {
    const stepDuration = durationMs / 3;

    const t1 = setTimeout(() => setStage(1), stepDuration);
    const t2 = setTimeout(() => setStage(2), stepDuration * 2);
    const t3 = setTimeout(() => {
      if (onComplete) onComplete();
    }, durationMs);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [durationMs, onComplete]);

  const CurrentIcon = stages[stage]?.icon || Activity;

  return (
    <div className="fixed inset-0 z-[100] bg-[#05070B] flex flex-col items-center justify-center select-none overflow-hidden">
      {/* Background ambient spotlight */}
      <div className="absolute w-[450px] h-[450px] bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute w-[350px] h-[350px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center space-y-7 max-w-sm px-4 text-center">
        {/* Logo with traveling laser beam */}
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-2xl font-black shadow-2xl shadow-blue-500/40 border border-white/20">
            N
          </div>
          {/* Laser beam traveling across */}
          <div className="absolute -inset-1 rounded-2xl border border-cyan-400/40 blur-[1px] animate-pulse" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-black text-white tracking-widest uppercase font-mono">
            NEXORA <span className="text-blue-400">MARKET</span>
          </h2>
          <p className="text-[11px] text-slate-400 font-mono tracking-wider">
            INSTITUTIONAL QUANT SYSTEM
          </p>
        </div>

        {/* Progress Conduit Bar */}
        <div className="w-56 h-1 bg-white/[0.08] rounded-full overflow-hidden relative">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-500"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: durationMs / 1000, ease: 'easeInOut' }}
          />
        </div>

        {/* Stage Label */}
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <CurrentIcon
            className="w-3.5 h-3.5 animate-spin"
            style={{ color: stages[stage]?.color || '#3B82F6' }}
          />
          <span className="font-semibold tracking-wider">{stages[stage]?.label}</span>
        </div>
      </div>
    </div>
  );
};

export default MarketLoadingScreen;
