import React, { useState } from 'react';
import { Star, ShoppingCart, Heart, Check, Sparkles, AlertCircle } from 'lucide-react';
import { Product } from '../../types/marketplace';
import { useMarketplace } from '../../context/MarketplaceContext';

interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'horizontal';
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, variant = 'grid' }) => {
  const { navigateToProduct, addToCart, toggleWishlist, isInWishlist } = useMarketplace();
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const mainImage = product.images?.[0] || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80';
  const totalStock = product.totalStock !== undefined ? product.totalStock : 25;
  const isOutOfStock = totalStock <= 0;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock || isAdding) return;
    try {
      setIsAdding(true);
      await addToCart(product.id);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  if (variant === 'horizontal') {
    return (
      <div
        onClick={() => navigateToProduct(product.slug)}
        className="group flex flex-col sm:flex-row bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md"
      >
        <div className="relative w-full sm:w-44 h-44 bg-neutral-950 rounded-xl overflow-hidden flex-shrink-0 border border-neutral-800/80">
          <img
            src={mainImage}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {product.discountPercent > 0 && (
            <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow">
              -{product.discountPercent}%
            </span>
          )}
          <button
            onClick={handleToggleWishlist}
            className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md transition-colors ${
              inWishlist ? 'bg-rose-500 text-white' : 'bg-neutral-900/80 text-neutral-400 hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-medium text-blue-400 uppercase tracking-wider">
                {product.category?.name || 'General'}
              </span>
              {product.brand && (
                <>
                  <span className="text-neutral-600">•</span>
                  <span className="text-xs text-neutral-400 font-medium">{product.brand.name}</span>
                </>
              )}
            </div>

            <h3 className="font-semibold text-sm text-neutral-100 group-hover:text-blue-400 transition-colors line-clamp-1 mb-1">
              {product.title}
            </h3>

            <p className="text-xs text-neutral-400 line-clamp-2 mb-2">{product.description}</p>

            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center text-amber-400 text-xs font-semibold">
                <Star className="w-3.5 h-3.5 fill-current mr-1" />
                {product.rating.toFixed(1)}
              </div>
              <span className="text-xs text-neutral-500">({product.reviewCount} reviews)</span>
              {product.seller && (
                <span className="text-xs text-neutral-500 ml-auto">
                  Sold by <strong className="text-neutral-300 font-medium">{product.seller.storeName}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-neutral-800">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-white">${product.salePrice.toFixed(2)}</span>
              {product.basePrice > product.salePrice && (
                <span className="text-xs text-neutral-500 line-through">${product.basePrice.toFixed(2)}</span>
              )}
            </div>

            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock || isAdding}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isOutOfStock
                  ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  : justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Added
                </>
              ) : isOutOfStock ? (
                'Out of Stock'
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => navigateToProduct(product.slug)}
      className="group relative flex flex-col bg-neutral-900 border border-neutral-800/90 hover:border-neutral-700/80 rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1"
    >
      {/* Product Image Area */}
      <div className="relative aspect-square w-full bg-neutral-950 overflow-hidden">
        <img
          src={mainImage}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Badges Overlay */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {product.discountPercent > 0 && (
            <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md">
              -{product.discountPercent}%
            </span>
          )}
          {product.isFeatured && (
            <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" /> Featured
            </span>
          )}
        </div>

        {/* Wishlist Heart Button */}
        <button
          onClick={handleToggleWishlist}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition-all z-10 shadow-sm ${
            inWishlist
              ? 'bg-rose-500 text-white'
              : 'bg-neutral-900/80 text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
          title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-current' : ''}`} />
        </button>

        {/* Low Stock Badge */}
        {totalStock > 0 && totalStock <= 5 && (
          <div className="absolute bottom-2 left-2 bg-amber-500/90 text-neutral-950 font-bold text-[10px] px-2 py-0.5 rounded shadow backdrop-blur-sm flex items-center gap-1">
            <AlertCircle className="w-2.5 h-2.5" /> Only {totalStock} left
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Brand */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 mb-1.5 font-medium">
            <span className="text-blue-400">{product.category?.name || 'Category'}</span>
            {product.brand && <span className="text-neutral-500 truncate max-w-[80px]">{product.brand.name}</span>}
          </div>

          {/* Title */}
          <h3 className="font-semibold text-sm text-neutral-100 group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug mb-2 min-h-[2.5rem]">
            {product.title}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-3">
            <div className="flex items-center text-amber-400 text-xs font-semibold">
              <Star className="w-3.5 h-3.5 fill-current mr-0.5" />
              {product.rating.toFixed(1)}
            </div>
            <span className="text-xs text-neutral-500">({product.reviewCount})</span>
            {totalStock > 0 ? (
              <span className="ml-auto text-[10px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-1.5 py-0.5 rounded">
                In Stock
              </span>
            ) : (
              <span className="ml-auto text-[10px] font-medium text-rose-400 bg-rose-950/60 border border-rose-800/40 px-1.5 py-0.5 rounded">
                Out of Stock
              </span>
            )}
          </div>
        </div>

        {/* Price & Action */}
        <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between">
          <div>
            <div className="text-base font-extrabold text-white tracking-tight">
              ${product.salePrice.toFixed(2)}
            </div>
            {product.basePrice > product.salePrice && (
              <div className="text-xs text-neutral-500 line-through">
                ${product.basePrice.toFixed(2)}
              </div>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className={`p-2.5 rounded-xl font-semibold flex items-center justify-center transition-all ${
              isOutOfStock
                ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                : justAdded
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20'
            }`}
            title={justAdded ? 'Added!' : 'Add to cart'}
          >
            {justAdded ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
