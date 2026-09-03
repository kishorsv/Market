import React from 'react';
import { useApp } from '../../context/AppContext';
import { Brain, ShieldAlert, Cpu, Sparkles, Terminal, BookOpen, Lock } from 'lucide-react';

export const Footer: React.FC = () => {
  const { setActivePage } = useApp();

  return (
    <footer className="bg-neutral-950 border-t border-neutral-800 text-neutral-400 text-xs py-12 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Important Ethical Risk Disclaimer Banner */}
        <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4 text-neutral-300 flex items-start gap-3.5">
          <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-semibold text-amber-300 text-xs tracking-wide uppercase">
              Financial Risk & Model Uncertainty Notice
            </h4>
            <p className="text-[11px] leading-relaxed text-neutral-300">
              <strong>NEXORA AI</strong> predictions, uncertainty intervals, backtesting metrics, and technical indicators are computed strictly for educational, scientific research, and informational purposes. Machine learning time-series models generate statistical probability distributions based on historical patterns; they are <strong>NOT guaranteed future outcomes</strong> and do <strong>NOT constitute financial, investment, tax, or trading advice</strong>. Financial markets carry inherent systemic risks and sudden regime shifts.
            </p>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center">
                <Brain className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-bold text-white tracking-wider text-sm">NEXORA AI</span>
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-400">
              Enterprise-grade quantitative intelligence engine integrating walk-forward machine learning ensembles, real-time technical indicators, and explainable AI market signal fusion.
            </p>
            <div className="flex items-center gap-2 text-[10px] text-neutral-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>All Systems Operational (v3.4 Production)</span>
            </div>
          </div>

          {/* Col 2: Machine Learning Pipeline */}
          <div className="space-y-2">
            <h5 className="font-semibold text-neutral-200 uppercase tracking-wider text-[11px]">
              ML Pipeline Architecture
            </h5>
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-blue-400" />
                <span>Gradient Boosted Trees (XGBoost)</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-cyan-400" />
                <span>Temporal LSTM Neural Network</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-indigo-400" />
                <span>Random Forest Regressors</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span>Chronological Walk-Forward Validation</span>
              </li>
            </ul>
          </div>

          {/* Col 3: Navigation Quick Links */}
          <div className="space-y-2">
            <h5 className="font-semibold text-neutral-200 uppercase tracking-wider text-[11px]">
              Platform Modules
            </h5>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button onClick={() => setActivePage('predictor')} className="text-left hover:text-white transition-colors">
                AI Predictor
              </button>
              <button onClick={() => setActivePage('technicals')} className="text-left hover:text-white transition-colors">
                Technical Studio
              </button>
              <button onClick={() => setActivePage('backtest')} className="text-left hover:text-white transition-colors">
                Backtesting Lab
              </button>
              <button onClick={() => setActivePage('models')} className="text-left hover:text-white transition-colors">
                Model Arena
              </button>
              <button onClick={() => setActivePage('market')} className="text-left hover:text-white transition-colors">
                Sector Heatmap
              </button>
              <button onClick={() => setActivePage('compare')} className="text-left hover:text-white transition-colors">
                Stock Comparison
              </button>
            </div>
          </div>

          {/* Col 4: Data Integrity & Transparency */}
          <div className="space-y-2">
            <h5 className="font-semibold text-neutral-200 uppercase tracking-wider text-[11px]">
              Transparency & Ethics
            </h5>
            <p className="text-[11px] leading-relaxed text-neutral-400">
              No black-box claims. Every prediction provides feature contribution weights, confidence intervals, and full backtesting drawdown audit trails.
            </p>
            <button
              onClick={() => setActivePage('about')}
              className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium text-[11px]"
            >
              <BookOpen className="w-3 h-3" />
              Read Research Methodology
            </button>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-400">
          <div>
            © {new Date().getFullYear()} NEXORA AI Platform. Built with Google AI Studio & Gemini.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Lock className="w-3 h-3 text-neutral-400" />
              Client-Safe API Routing
            </span>
            <span>•</span>
            <span>Version 3.4.0-Production</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
