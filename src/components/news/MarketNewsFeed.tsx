import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Newspaper,
  Clock,
  ExternalLink,
  Sparkles,
  TrendingUp,
  Tag,
  Bookmark,
  Share2,
  ChevronRight,
} from 'lucide-react';

interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  source: string;
  time: string;
  category: 'MACRO' | 'DERIVATIVES' | 'EARNINGS' | 'REGULATORY' | 'TECH';
  imageUrl?: string;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  impact: 'HIGH' | 'MEDIUM';
}

export const MarketNewsFeed: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const articles: NewsArticle[] = [
    {
      id: 'news-1',
      title: 'RBI Monetary Policy Committee Maintains Stance on Neutral Liquidity Amid Steady Growth',
      summary: 'Domestic benchmark indices rallied led by large-cap financial institutions as banking liquidity conditions remain supported by strong deposit mobilization and credit expansion.',
      source: 'NEXORA Macro Wire',
      time: '18m ago',
      category: 'MACRO',
      imageUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80',
      sentiment: 'BULLISH',
      impact: 'HIGH',
    },
    {
      id: 'news-2',
      title: 'NSE Index Derivatives Open Interest Surpasses Historic High Ahead of Monthly Expiry',
      summary: 'Heavy put writing witnessed at near-the-money strikes suggests institutional desks are pricing in low directional volatility into quarterly settlement.',
      source: 'F&O Derivatives Desk',
      time: '42m ago',
      category: 'DERIVATIVES',
      imageUrl: 'https://images.unsplash.com/photo-1642543492481-44e81e3914a7?w=600&auto=format&fit=crop&q=80',
      sentiment: 'BULLISH',
      impact: 'HIGH',
    },
    {
      id: 'news-3',
      title: 'Global Semiconductor Supply Chains See Acceleration in AI Compute Cluster Deployments',
      summary: 'Foundry utilization rates reach 94% as major datacenter hyperscalers expand capital expenditure guidance for next-generation GPU server racks.',
      source: 'Global Tech Insight',
      time: '1h ago',
      category: 'TECH',
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80',
      sentiment: 'BULLISH',
      impact: 'MEDIUM',
    },
    {
      id: 'news-4',
      title: 'SEBI Clarifies Algo Trading Framework for Institutional Margin Deployment',
      summary: 'Updated guidelines reduce compliance friction for systematic quant models while maintaining rigorous risk buffers on co-located execution gateways.',
      source: 'Regulatory Bulletin',
      time: '2h ago',
      category: 'REGULATORY',
      imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80',
      sentiment: 'NEUTRAL',
      impact: 'MEDIUM',
    },
  ];

  const filtered = selectedCategory === 'ALL'
    ? articles
    : articles.filter((a) => a.category === selectedCategory);

  const featured = filtered[0] || articles[0];
  const rest = filtered.slice(1);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-purple-400">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Market Intelligence Wire
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Curated macro developments, institutional order flow, and regulatory dispatches
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'MACRO', 'DERIVATIVES', 'TECH', 'REGULATORY'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-white bg-white/[0.03] border border-white/[0.06]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Story (Large Lead Hero) */}
      {featured && (
        <motion.div
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          className="group relative rounded-3xl bg-[#090D15]/95 border border-white/[0.09] hover:border-purple-500/40 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl overflow-hidden cursor-pointer transition-all duration-300"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {featured.category}
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  {featured.sentiment}
                </span>
                <span className="text-xs font-mono text-slate-500">•</span>
                <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {featured.time}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight group-hover:text-purple-300 transition-colors leading-snug">
                {featured.title}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
                {featured.summary}
              </p>

              <div className="pt-2 flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="text-slate-300 font-semibold">{featured.source}</span>
                <span className="text-purple-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Read Analysis <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>

            {/* Thumbnail */}
            <div className="lg:col-span-5 h-56 sm:h-64 rounded-2xl overflow-hidden border border-white/[0.08] relative">
              <img
                src={featured.imageUrl}
                alt={featured.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            </div>
          </div>
        </motion.div>
      )}

      {/* Secondary Stories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rest.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            className="group rounded-2xl bg-[#090D15]/90 border border-white/[0.08] hover:border-white/20 p-5 shadow-lg backdrop-blur-xl flex flex-col justify-between cursor-pointer transition-all duration-200"
          >
            <div className="space-y-3">
              <div className="h-36 rounded-xl overflow-hidden border border-white/[0.06] relative">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <span className="absolute top-2 left-2 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white border border-white/20">
                  {item.category}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                <span>{item.source}</span>
                <span>•</span>
                <span>{item.time}</span>
              </div>

              <h4 className="font-bold text-white text-sm tracking-tight group-hover:text-blue-400 transition-colors line-clamp-2">
                {item.title}
              </h4>

              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {item.summary}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="text-emerald-400 font-bold text-[10px]">{item.sentiment}</span>
              <span className="text-blue-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Examine <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default MarketNewsFeed;
