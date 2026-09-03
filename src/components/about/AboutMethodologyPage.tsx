import React from 'react';
import {
  BookOpen,
  Cpu,
  ShieldCheck,
  Activity,
  Layers,
  Sparkles,
  Terminal,
  Lock,
  Compass,
} from 'lucide-react';

export const AboutMethodologyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Quantitative Research Methodology</h1>
            <p className="text-xs sm:text-sm text-neutral-400">
              Technical documentation on model architectures, walk-forward validation, and feature engineering.
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Time-Series Integrity & Preventing Lookahead Bias */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Terminal className="w-4 h-4 text-blue-400" />
          1. Chronological Walk-Forward Validation (Zero Data Leakage)
        </h2>
        <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
          Standard k-fold cross validation causes severe overfitting when applied to financial time series because randomly shuffled folds leak future information into the training dataset (known as <em>lookahead bias</em>).
        </p>
        <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 text-xs text-neutral-400 space-y-2">
          <p className="font-mono text-blue-300">
            <strong>NEXORA Partition Rule:</strong> [Train: 0% → 80% Chronological Time] | [Test: 80% → 100% Out-of-Sample Future]
          </p>
          <p>
            Feature normalization parameters (mean and standard deviation) are computed strictly on the training partition and projected forward.
          </p>
        </div>
      </div>

      {/* Section 2: Model Architecture Families */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          2. Model Ensemble Architecture
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-1.5">
            <h4 className="font-bold text-white">Gradient Boosted Trees (XGBoost)</h4>
            <p className="text-neutral-400 leading-relaxed">
              Iteratively optimizes second-order Taylor loss functions with tree shrinkage (learning rate 0.05) to capture non-linear momentum interactions.
            </p>
          </div>

          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-1.5">
            <h4 className="font-bold text-white">Temporal LSTM Recurrent Networks</h4>
            <p className="text-neutral-400 leading-relaxed">
              Sequential deep learning cells with forget, input, and output gates that retain multi-week memory patterns without vanishing gradients.
            </p>
          </div>

          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-1.5">
            <h4 className="font-bold text-white">Random Forest Classifiers</h4>
            <p className="text-neutral-400 leading-relaxed">
              Ensemble of 150 randomized decision trees using bootstrap aggregation (bagging) to minimize single-feature variance.
            </p>
          </div>

          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-1.5">
            <h4 className="font-bold text-white">Ridge Regularized Linear Models</h4>
            <p className="text-neutral-400 leading-relaxed">
              L2-regularized linear baseline providing completely transparent, interpretable weights across standardized technical indicators.
            </p>
          </div>
        </div>
      </div>

      {/* Section 3: Uncertainty Intervals */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          3. Confidence Intervals & Expanding Uncertainty Cones
        </h2>
        <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
          Because future market entropy compounds with time, point-estimate predictions without confidence intervals are mathematically flawed. NEXORA models uncertainty using standard deviation expansions:
        </p>
        <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 font-mono text-xs text-neutral-300 space-y-2">
          <div>• <strong>80% Confidence Interval:</strong> Target Price ± (1.28 × Daily Volatility × √t × Price)</div>
          <div>• <strong>95% Confidence Interval:</strong> Target Price ± (1.96 × Daily Volatility × √t × Price)</div>
        </div>
      </div>
    </div>
  );
};
