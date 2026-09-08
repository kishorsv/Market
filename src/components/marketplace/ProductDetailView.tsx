import React, { useState, useEffect } from 'react';
import {
  Star,
  ShoppingCart,
  Heart,
  Truck,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Check,
  Store,
  AlertCircle,
  ThumbsUp,
  Share2,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { ProductCard } from './ProductCard';
import { marketApi } from '../../services/marketplaceApi';
import { Product, ProductVariant } from '../../types/marketplace';

export const ProductDetailView: React.FC = () => {
  const {
    selectedProductId,
    setMarketView,
    addToCart,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useMarketplace();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'ai-summary'>('specs');
  const [isAdding, setIsAdding] = useState(false);
  const [aiSummary, setAiSummary] = useState<{
    summary: string;
    pros: string[];
    cons: string[];
    sentimentScore: number;
  } | null>(null);
  const [loadingAiSummary, setLoadingAiSummary] = useState(false);

  useEffect(() => {
    if (!selectedProductId) return;

    const loadProduct = async () => {
      try {
        setLoading(true);
        const data = await marketApi.getProduct(selectedProductId);
        setProduct(data);
        if (data.variants && data.variants.length > 0) {
          setSelectedVariant(data.variants[0]);
        }
        setSelectedImageIndex(0);
        setQuantity(1);
      } catch (err) {
        console.error('Failed to load product details:', err);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [selectedProductId]);

  // Lazy load AI Review Summary when tab is selected
  useEffect(() => {
    if (activeTab === 'ai-summary' && !aiSummary && product) {
      const fetchAi = async () => {
        try {
          setLoadingAiSummary(true);
          const res = await marketApi.getReviewSummary(product.id);
          setAiSummary(res);
        } catch (err) {
          console.error('Failed to load AI review summary:', err);
        } finally {
          setLoadingAiSummary(false);
        }
      };
      fetchAi();
    }
  }, [activeTab, aiSummary, product]);

  if (loading || !product) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs text-neutral-400 font-medium">Loading product details...</p>
      </div>
    );
  }

  const inWishlist = isInWishlist(product.id);
  const currentPrice = selectedVariant?.price || product.salePrice;
  const currentStock = selectedVariant ? selectedVariant.stockQuantity : product.totalStock || 20;
  const isOutOfStock = currentStock <= 0;

  const handleAddToCart = async () => {
    if (isOutOfStock || isAdding) return;
    try {
      setIsAdding(true);
      await addToCart(product.id, selectedVariant?.id, quantity);
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (isOutOfStock) return;
    try {
      await addToCart(product.id, selectedVariant?.id, quantity);
      setMarketView('checkout');
    } catch {}
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-neutral-400">
        <button onClick={() => setMarketView('explore')} className="hover:text-white transition-colors">
          Home
        </button>
        <ChevronRight className="w-3 h-3 text-neutral-600" />
        <button
          onClick={() => {
            setMarketView('catalog');
          }}
          className="hover:text-white transition-colors"
        >
          {product.category?.name || 'Catalog'}
        </button>
        <ChevronRight className="w-3 h-3 text-neutral-600" />
        <span className="text-neutral-200 truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Main Top Section: Image Gallery + Purchase Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left Column: Image Gallery (5 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square w-full bg-neutral-950 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
            <img
              src={product.images[selectedImageIndex] || product.images[0]}
              alt={product.title}
              className="w-full h-full object-cover transition-all duration-300"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-lg">
                -{product.discountPercent}% OFF
              </span>
            )}
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`absolute top-4 right-4 p-2.5 rounded-full backdrop-blur-md transition-all shadow-lg ${
                inWishlist ? 'bg-rose-500 text-white' : 'bg-neutral-900/80 text-neutral-400 hover:text-white'
              }`}
            >
              <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Thumbnail Strip */}
          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                    selectedImageIndex === idx
                      ? 'border-blue-500 scale-105 shadow-md'
                      : 'border-neutral-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Title, Variants, Pricing & Purchase CTA (6 cols) */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Category & Brand Badges */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider bg-blue-950/60 border border-blue-800/40 px-2.5 py-0.5 rounded-md">
                  {product.category?.name}
                </span>
                {product.brand && (
                  <span className="text-xs font-medium text-neutral-300 bg-neutral-800 border border-neutral-700 px-2.5 py-0.5 rounded-md">
                    {product.brand.name}
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Product link copied to clipboard!', 'success');
                }}
                className="text-neutral-400 hover:text-white text-xs flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-neutral-850"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
              {product.title}
            </h1>

            {/* Rating & Seller Row */}
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center text-amber-400 font-bold gap-1 bg-amber-950/40 border border-amber-800/40 px-2 py-0.5 rounded-md">
                <Star className="w-4 h-4 fill-current" />
                <span>{product.rating.toFixed(1)}</span>
                <span className="text-neutral-400 font-normal">({product.reviewCount} customer reviews)</span>
              </div>

              {product.seller && (
                <div className="flex items-center gap-1.5 text-neutral-300">
                  <Store className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Fulfilled by{' '}
                    <strong className="text-white font-medium">{product.seller.storeName}</strong>
                  </span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950/50 border border-emerald-800/40 px-1.5 py-0.2 rounded font-semibold">
                    Verified Merchant
                  </span>
                </div>
              )}
            </div>

            {/* Price Display */}
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                ${currentPrice.toFixed(2)}
              </span>
              {product.basePrice > currentPrice && (
                <>
                  <span className="text-sm text-neutral-500 line-through">
                    ${product.basePrice.toFixed(2)}
                  </span>
                  <span className="text-xs font-bold text-rose-400 bg-rose-950/50 border border-rose-800/40 px-2 py-0.5 rounded">
                    Save ${(product.basePrice - currentPrice).toFixed(2)}
                  </span>
                </>
              )}
            </div>

            {/* Short Description */}
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed pt-1">
              {product.description}
            </p>

            {/* Variant Selector */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                  Select Edition / Configuration:
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVariant(v);
                        if (quantity > v.stockQuantity) setQuantity(Math.max(1, v.stockQuantity));
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all text-left flex items-center gap-2 ${
                        selectedVariant?.id === v.id
                          ? 'bg-blue-600/20 border-blue-500 text-white shadow-md'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="text-[10px] text-neutral-400 font-normal">(${v.price.toFixed(2)})</span>
                      {selectedVariant?.id === v.id && <Check className="w-3.5 h-3.5 text-blue-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Availability */}
            <div className="pt-2 flex items-center gap-2 text-xs">
              <span className="text-neutral-400">Availability:</span>
              {isOutOfStock ? (
                <span className="font-bold text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Out of Stock
                </span>
              ) : currentStock <= 5 ? (
                <span className="font-bold text-amber-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Only {currentStock} units remaining!
                </span>
              ) : (
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> In Stock ({currentStock} available)
                </span>
              )}
            </div>

            {/* Quantity Selector & Action Buttons */}
            <div className="space-y-3 pt-4 border-t border-neutral-800">
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-neutral-750 bg-neutral-950 rounded-xl p-1">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="w-8 h-8 flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 text-sm font-bold"
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-xs font-bold text-white">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                    disabled={quantity >= currentStock || isOutOfStock}
                    className="w-8 h-8 flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 text-sm font-bold"
                  >
                    +
                  </button>
                </div>

                {/* Add to Cart */}
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isAdding}
                  className={`flex-1 py-3 px-5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    isOutOfStock
                      ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  {isAdding ? 'Adding...' : 'Add to Cart'}
                </button>

                {/* Buy Now Direct */}
                <button
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className="py-3 px-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-emerald-600/30 disabled:opacity-50"
                >
                  Buy Now
                </button>
              </div>
            </div>

            {/* Guarantees Box */}
            <div className="grid grid-cols-3 gap-2.5 pt-4 text-[11px] text-neutral-400 border-t border-neutral-800/80">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <span>Fast 2-Day Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>2-Year Warranty</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span>30-Day Free Return</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section: Specifications, AI Review Summary, Customer Reviews */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-4 border-b border-neutral-800 pb-4 mb-6">
          <button
            onClick={() => setActiveTab('specs')}
            className={`pb-2 text-xs sm:text-sm font-bold transition-all relative ${
              activeTab === 'specs' ? 'text-blue-400' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Technical Specifications
            {activeTab === 'specs' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('ai-summary')}
            className={`pb-2 text-xs sm:text-sm font-bold transition-all relative flex items-center gap-1.5 ${
              activeTab === 'ai-summary' ? 'text-blue-400' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            AI Review Verdict
            {activeTab === 'ai-summary' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-2 text-xs sm:text-sm font-bold transition-all relative ${
              activeTab === 'reviews' ? 'text-blue-400' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Customer Reviews ({product.reviews?.length || product.reviewCount})
            {activeTab === 'reviews' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 rounded-full" />
            )}
          </button>
        </div>

        {/* Tab 1: Specifications */}
        {activeTab === 'specs' && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white mb-2">Detailed Product Specifications</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {product.specifications && Object.keys(product.specifications).length > 0 ? (
                Object.entries(product.specifications).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl flex items-center justify-between text-xs"
                  >
                    <span className="text-neutral-400 font-medium">{key}</span>
                    <span className="text-white font-semibold">{val}</span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-neutral-400">Standard specifications apply to this model.</div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Gemini AI Review Summary */}
        {activeTab === 'ai-summary' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-950/40 via-purple-950/30 to-neutral-950 border border-blue-500/20 rounded-2xl">
              <div className="p-3 bg-blue-600/20 text-blue-400 rounded-xl">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Gemini 3.8 Customer Sentiment Analysis</h4>
                <p className="text-xs text-neutral-400">
                  Synthesizing hundreds of verified owner purchase reviews to surface honest pros and cons.
                </p>
              </div>
            </div>

            {loadingAiSummary ? (
              <div className="py-12 text-center text-xs text-neutral-400 animate-pulse">
                Gemini AI is analyzing reviews and extracting pros and cons...
              </div>
            ) : aiSummary ? (
              <div className="space-y-5">
                <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
                      Overall Customer Sentiment
                    </span>
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded">
                      {aiSummary.sentimentScore}% Positive Satisfaction
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">{aiSummary.summary}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Pros */}
                  <div className="p-4 bg-neutral-950 border border-emerald-900/30 rounded-2xl">
                    <h5 className="font-bold text-xs text-emerald-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <ThumbsUp className="w-3.5 h-3.5" /> What Buyers Love
                    </h5>
                    <ul className="space-y-1.5">
                      {aiSummary.pros.map((pro, i) => (
                        <li key={i} className="text-xs text-neutral-300 flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                          <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Cons */}
                  <div className="p-4 bg-neutral-950 border border-rose-900/30 rounded-2xl">
                    <h5 className="font-bold text-xs text-rose-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" /> Notable Considerations
                    </h5>
                    <ul className="space-y-1.5">
                      {aiSummary.cons && aiSummary.cons.length > 0 ? (
                        aiSummary.cons.map((con, i) => (
                          <li key={i} className="text-xs text-neutral-300 flex items-start gap-2">
                            <span className="text-rose-400 font-bold">•</span>
                            <span>{con}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-xs text-neutral-400">No recurring drawbacks reported by buyers.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Tab 3: Customer Reviews */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-4">
                <div className="text-3xl font-black text-white">{product.rating.toFixed(1)}</div>
                <div>
                  <div className="flex items-center text-amber-400 text-xs">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Based on {product.reviewCount} verified purchases
                  </p>
                </div>
              </div>
            </div>

            {/* Individual Reviews */}
            <div className="space-y-4">
              {product.reviews && product.reviews.length > 0 ? (
                product.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-xs">
                          {rev.userName[0]}
                        </div>
                        <span className="text-xs font-bold text-white">{rev.userName}</span>
                        {rev.isVerifiedPurchase && (
                          <span className="text-[10px] text-emerald-400 font-medium bg-emerald-950/60 border border-emerald-800/40 px-1.5 py-0.2 rounded">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="flex items-center text-amber-400 text-xs">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${s <= rev.rating ? 'fill-current' : 'text-neutral-700'}`}
                          />
                        ))}
                      </div>
                    </div>
                    {rev.title && <h5 className="text-xs font-bold text-neutral-100">{rev.title}</h5>}
                    <p className="text-xs text-neutral-300 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-neutral-400">No reviews published yet for this item.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Related Products Carousel */}
      {product.relatedProducts && product.relatedProducts.length > 0 && (
        <div className="space-y-4 pt-4">
          <h3 className="text-lg font-bold text-white tracking-tight">Frequently Bought Together</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {product.relatedProducts.map((rel) => (
              <div
                key={rel.id}
                onClick={() => {
                  useMarketplace().navigateToProduct(rel.slug);
                }}
                className="p-4 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl cursor-pointer transition-all hover:-translate-y-1 shadow-sm"
              >
                <img
                  src={rel.thumbnail}
                  alt={rel.title}
                  className="w-full h-36 object-cover rounded-xl mb-3 bg-neutral-950"
                />
                <h4 className="font-semibold text-xs text-white line-clamp-1 mb-1">{rel.title}</h4>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">${rel.salePrice.toFixed(2)}</span>
                  <div className="flex items-center text-amber-400 text-[11px]">
                    <Star className="w-3 h-3 fill-current mr-0.5" />
                    {rel.rating.toFixed(1)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
