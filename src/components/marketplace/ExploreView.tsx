import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
  Flame,
  Star,
  ChevronRight,
  Clock,
  Zap,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { ProductCard } from './ProductCard';
import { marketApi } from '../../services/marketplaceApi';
import { Product } from '../../types/marketplace';

export const ExploreView: React.FC = () => {
  const {
    setMarketView,
    setSearchFilter,
    categories,
    navigateToProduct,
    setIsAiConciergeOpen,
  } = useMarketplace();

  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [flashDeals, setFlashDeals] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Flash deal countdown timer (e.g. 05:42:19 remaining)
  const [timeLeft, setTimeLeft] = useState({ hours: 5, minutes: 42, seconds: 18 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        const data = await marketApi.getProducts({ limit: 12 });
        const featured = data.products.filter((p) => p.isFeatured || p.rating >= 4.8);
        setFeaturedProducts(featured.length > 0 ? featured : data.products);

        // Flash deals: items with highest discount percent
        const deals = [...data.products]
          .sort((a, b) => b.discountPercent - a.discountPercent)
          .slice(0, 4);
        setFlashDeals(deals);
      } catch (err) {
        console.error('Failed to load explore products:', err);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  return (
    <div className="space-y-10 pb-16">
      {/* 1. Hero Spotlight Area */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 border border-neutral-800 p-8 sm:p-12 shadow-2xl">
        {/* Glow ambient effects */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Generation Multi-Vendor Marketplace</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15] mb-4">
            Curated High-End Tech, Audio & Performance Gear.
          </h1>

          <p className="text-sm sm:text-base text-neutral-300 mb-8 leading-relaxed">
            Discover verified merchant storefronts, real-time inventory synchronization, instant cart checkout,
            and intelligent AI product discovery.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => {
                setSearchFilter({ query: '', category: '', brand: '', sort: 'featured' });
                setMarketView('catalog');
              }}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-600/25 flex items-center gap-2"
            >
              Explore Full Catalog
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsAiConciergeOpen(true)}
              className="px-5 py-3 bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 hover:text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-blue-400" />
              Ask AI Shopping Concierge
            </button>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-6 pt-8 mt-8 border-t border-neutral-800/80">
            <div>
              <p className="text-xl sm:text-2xl font-black text-white">100%</p>
              <p className="text-xs text-neutral-400 font-medium">Verified Merchants</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-white">&lt; 2 Days</p>
              <p className="text-xs text-neutral-400 font-medium">Priority Delivery</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-white">30 Days</p>
              <p className="text-xs text-neutral-400 font-medium">Money-Back Guarantee</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Category Browse Grid */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Shop by Category</h2>
            <p className="text-xs text-neutral-400">Explore curated collections engineered for quality</p>
          </div>
          <button
            onClick={() => {
              setSearchFilter({ query: '', category: '', brand: '', sort: 'featured' });
              setMarketView('catalog');
            }}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
          >
            View All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSearchFilter({ query: '', category: cat.slug, brand: '', sort: 'featured' });
                setMarketView('catalog');
              }}
              className="group text-left p-4 rounded-2xl bg-neutral-900 border border-neutral-800 hover:border-blue-500/50 hover:bg-neutral-850 transition-all shadow-sm hover:shadow-lg hover:-translate-y-0.5"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold mb-3 group-hover:scale-110 transition-transform">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-sm text-neutral-100 group-hover:text-blue-400 transition-colors">
                {cat.name}
              </h4>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {cat.product_count || 0} Products
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Limited-Time Flash Deals */}
      <div className="bg-gradient-to-r from-neutral-900 via-neutral-900 to-rose-950/30 border border-neutral-800 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-600/20 border border-rose-500/30 text-rose-400 rounded-xl">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">Flash Deals</h2>
                <span className="bg-rose-600 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded">
                  Limited Quantity
                </span>
              </div>
              <p className="text-xs text-neutral-400">Special manufacturer direct promotional prices</p>
            </div>
          </div>

          {/* Countdown Clock */}
          <div className="flex items-center gap-2 bg-neutral-950/80 border border-neutral-800 px-4 py-2 rounded-xl text-xs">
            <Clock className="w-4 h-4 text-rose-400" />
            <span className="text-neutral-400">Ends in:</span>
            <span className="font-mono font-bold text-white tracking-wider">
              {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:
              {String(timeLeft.seconds).padStart(2, '0')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {flashDeals.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>

      {/* 4. Featured Flagship Products */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Featured In Catalog</h2>
            <p className="text-xs text-neutral-400">Top-rated items with 5-star customer ratings</p>
          </div>
          <button
            onClick={() => {
              setSearchFilter({ query: '', category: '', brand: '', sort: 'rating' });
              setMarketView('catalog');
            }}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
          >
            See More <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 bg-neutral-900 border border-neutral-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredProducts.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </div>

      {/* 5. Trust & Platform Guarantees Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-6 border-t border-neutral-800">
        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-semibold text-xs text-white">Free Express Shipping</h5>
            <p className="text-[11px] text-neutral-400">On all US orders over $100</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-semibold text-xs text-white">Buyer Protection</h5>
            <p className="text-[11px] text-neutral-400">Full refund if item not as described</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/20">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-semibold text-xs text-white">30-Day Easy Returns</h5>
            <p className="text-[11px] text-neutral-400">Hassle-free prepaid return labels</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/20">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-semibold text-xs text-white">24/7 AI Concierge</h5>
            <p className="text-[11px] text-neutral-400">Instant expert technical assistance</p>
          </div>
        </div>
      </div>
    </div>
  );
};
