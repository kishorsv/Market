import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { ModelMetrics, ModelType } from '../../types/stock';
import {
  Cpu,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
  BarChart,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

export const ModelPerformanceCenter: React.FC = () => {
  const { selectedSymbol, selectedModel, setSelectedModel } = useApp();

  const [activeModel, setActiveModel] = useState<ModelType>(selectedModel);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [allModels, setAllModels] = useState<ModelMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadModelData(activeModel);
  }, [activeModel, selectedSymbol]);

  const loadModelData = async (mType: ModelType) => {
    setIsLoading(true);
    try {
      const [single, all] = await Promise.all([
        api.getModelMetrics(mType, selectedSymbol),
        api.compareModels(selectedSymbol),
      ]);
      setMetrics(single);
      setAllModels(all);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const modelTabs: { id: ModelType; label: string; badge: string }[] = [
    { id: 'xgboost', label: 'XGBoost (Gradient Boosted)', badge: 'Recommended' },
    { id: 'random_forest', label: 'Random Forest Ensemble', badge: 'Ensemble' },
    { id: 'lstm', label: 'LSTM Neural Network', badge: 'Deep Learning' },
    { id: 'linear_regression', label: 'Linear Ridge Model', badge: 'Classical' },
    { id: 'baseline', label: 'Moving Avg Benchmark', badge: 'Baseline' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Model Performance & Machine Learning Arena</h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Walk-forward evaluation, error distributions, confusion matrices, and explainability metrics for{' '}
              <span className="text-blue-400 font-mono font-bold">{selectedSymbol}</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Model Selection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none bg-neutral-950 p-1.5 rounded-2xl border border-neutral-800">
        {modelTabs.map((tab) => {
          const isSelected = activeModel === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveModel(tab.id);
                setSelectedModel(tab.id);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Single Model Detailed View */}
      {metrics && (
        <div className="space-y-6">
          {/* Top Scorecard Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {/* Directional Accuracy */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Directional Accuracy</span>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {metrics.directionalAccuracy}%
              </div>
              <span className="text-[10px] text-neutral-400">Out-of-sample test</span>
            </div>

            {/* Mean Absolute Error (MAE) */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">MAE (Absolute Error)</span>
              <div className="text-2xl font-black text-white font-mono">${metrics.mae}</div>
              <span className="text-[10px] text-neutral-400">Avg deviation</span>
            </div>

            {/* Root Mean Squared Error (RMSE) */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">RMSE</span>
              <div className="text-2xl font-black text-white font-mono">${metrics.rmse}</div>
              <span className="text-[10px] text-neutral-400">Penalizes large errors</span>
            </div>

            {/* Mean Absolute Percentage Error (MAPE) */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">MAPE</span>
              <div className="text-2xl font-black text-blue-400 font-mono">{metrics.mape}%</div>
              <span className="text-[10px] text-neutral-400">Percent deviation</span>
            </div>

            {/* Precision */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Precision</span>
              <div className="text-2xl font-black text-cyan-400 font-mono">{metrics.precision}%</div>
              <span className="text-[10px] text-neutral-400">Bullish call accuracy</span>
            </div>

            {/* Recall */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Recall</span>
              <div className="text-2xl font-black text-indigo-400 font-mono">{metrics.recall}%</div>
              <span className="text-[10px] text-neutral-400">Signal capture rate</span>
            </div>

            {/* Training Latency */}
            <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl space-y-1">
              <span className="text-[11px] text-neutral-400 block font-medium">Compute Duration</span>
              <div className="text-2xl font-black text-amber-400 font-mono">{metrics.trainingTimeMs}ms</div>
              <span className="text-[10px] text-neutral-400">{metrics.trainSamples} train rows</span>
            </div>
          </div>

          {/* Model Description & Technical Rigor */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: 2x2 Confusion Matrix */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="text-xs font-bold text-neutral-200 uppercase tracking-wider flex items-center justify-between">
                <span>Walk-Forward Out-Of-Sample Confusion Matrix</span>
                <span className="text-[11px] text-neutral-400 font-normal">{metrics.testSamples} test samples</span>
              </h2>

              <div className="grid grid-cols-2 gap-3 font-mono text-center">
                {/* True Positive */}
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-emerald-400 uppercase font-sans font-semibold">
                    True Positive (Correct Bull)
                  </span>
                  <div className="text-2xl font-black text-emerald-300">
                    {metrics.confusionMatrix.truePositive}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-sans">Predicted Up & Rose</span>
                </div>

                {/* False Positive */}
                <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-rose-400 uppercase font-sans font-semibold">
                    False Positive (False Bull)
                  </span>
                  <div className="text-2xl font-black text-rose-300">
                    {metrics.confusionMatrix.falsePositive}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-sans">Predicted Up & Dropped</span>
                </div>

                {/* False Negative */}
                <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-rose-400 uppercase font-sans font-semibold">
                    False Negative (Missed Bull)
                  </span>
                  <div className="text-2xl font-black text-rose-300">
                    {metrics.confusionMatrix.falseNegative}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-sans">Predicted Down & Rose</span>
                </div>

                {/* True Negative */}
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-emerald-400 uppercase font-sans font-semibold">
                    True Negative (Correct Bear)
                  </span>
                  <div className="text-2xl font-black text-emerald-300">
                    {metrics.confusionMatrix.trueNegative}
                  </div>
                  <span className="text-[10px] text-neutral-400 font-sans">Predicted Down & Dropped</span>
                </div>
              </div>
            </div>

            {/* Right: Feature Importance Breakdown */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="text-xs font-bold text-neutral-200 uppercase tracking-wider flex items-center justify-between">
                <span>Model Feature Importance Ranking</span>
                <span className="text-[11px] text-neutral-400 font-normal">Gini / Permutation Importance</span>
              </h2>

              <div className="space-y-3">
                {metrics.featureImportances.map((item, idx) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-300 font-medium">{item.feature}</span>
                      <span className="font-mono font-bold text-blue-400">
                        {(item.importance * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                        style={{ width: `${item.importance * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Model Strengths, Weaknesses, & Full Comparison Arena Table */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-6">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BarChart className="w-4 h-4 text-cyan-400" />
              Machine Learning Model Arena (Comparative Matrix)
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800">
                  <tr>
                    <th className="p-3">Model Architecture</th>
                    <th className="p-3">Family</th>
                    <th className="p-3">Directional Acc.</th>
                    <th className="p-3">MAE ($)</th>
                    <th className="p-3">RMSE ($)</th>
                    <th className="p-3">Precision</th>
                    <th className="p-3">Latency</th>
                    <th className="p-3">Primary Advantage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 font-mono">
                  {allModels.map((m) => {
                    const isCurrent = m.id === activeModel;
                    return (
                      <tr
                        key={m.id}
                        onClick={() => {
                          setActiveModel(m.id as ModelType);
                          setSelectedModel(m.id as ModelType);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isCurrent ? 'bg-blue-600/15 font-semibold' : 'hover:bg-neutral-800/40'
                        }`}
                      >
                        <td className="p-3 font-sans font-bold text-white flex items-center gap-2">
                          {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />}
                          <span>{m.name}</span>
                        </td>
                        <td className="p-3 font-sans text-neutral-400">{m.category}</td>
                        <td className="p-3 text-emerald-400 font-bold">{m.directionalAccuracy}%</td>
                        <td className="p-3 text-white">${m.mae}</td>
                        <td className="p-3 text-white">${m.rmse}</td>
                        <td className="p-3 text-cyan-400">{m.precision}%</td>
                        <td className="p-3 text-amber-400">{m.trainingTimeMs}ms</td>
                        <td className="p-3 font-sans text-[11px] text-neutral-300">
                          {m.strengths[0] || 'Standard baseline'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
