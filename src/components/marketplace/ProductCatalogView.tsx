import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Grid,
  List as ListIcon,
  Search,
  X,
  Star,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { ProductCard } from './ProductCard';
import { marketApi } from '../../services/marketplaceApi';
import { Product } from '../../types/marketplace';

export const ProductCatalogView: React.FC = () => {
  const {
    searchFilter,
    setSearchFilter,
    categories,
    brands,
    executeNlSearch,
  } = useMarketplace();

  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Local filter controls
  const [minPriceInput, setMinPriceInput] = useState<string>(searchFilter.minPrice ? String(searchFilter.minPrice) : '');
  const [maxPriceInput, setMaxPriceInput] = useState<string>(searchFilter.maxPrice ? String(searchFilter.maxPrice) : '');

  // Load products whenever searchFilter changes
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        setLoading(true);
        const data = await marketApi.getProducts({
          search: searchFilter.query,
          category: searchFilter.category,
          brand: searchFilter.brand,
          minPrice: searchFilter.minPrice,
          maxPrice: searchFilter.maxPrice,
          rating: searchFilter.rating,
          inStock: searchFilter.inStock,
          featured: searchFilter.featured,
          sort: searchFilter.sort,
          limit: 30,
        });
        setProducts(data.products);
        setTotalCount(data.pagination.total);
      } catch (err) {
        console.error('Failed to query products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCatalog();
  }, [searchFilter]);

  const handlePriceFilterApply = () => {
    setSearchFilter((prev) => ({
      ...prev,
      minPrice: minPriceInput ? parseFloat(minPriceInput) : undefined,
      maxPrice: maxPriceInput ? parseFloat(maxPriceInput) : undefined,
    }));
  };

  const handleClearFilters = () => {
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchFilter({
      query: '',
      category: '',
      brand: '',
      sort: 'featured',
    });
  };

  const hasActiveFilters =
    Boolean(searchFilter.query) ||
    Boolean(searchFilter.category) ||
    Boolean(searchFilter.brand) ||
    searchFilter.minPrice !== undefined ||
    searchFilter.maxPrice !== undefined ||
    searchFilter.rating !== undefined ||
    searchFilter.inStock ||
    searchFilter.featured;

  return (
    <div className="space-y-6 pb-16">
      {/* Top Bar: Title & Search Results Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Marketplace Catalog</h1>
          <p className="text-xs text-neutral-400">
            Showing <strong className="text-white">{totalCount}</strong> items available in store
            {searchFilter.query && (
              <span>
                {' '}for &ldquo;<span className="text-blue-400">{searchFilter.query}</span>&rdquo;
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Mobile Filter Trigger */}
          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="md:hidden flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold text-neutral-200"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters {hasActiveFilters && '(Active)'}
          </button>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-neutral-500 hidden sm:inline">Sort:</span>
            <select
              value={searchFilter.sort}
              onChange={(e) => setSearchFilter((prev) => ({ ...prev, sort: e.target.value }))}
              className="bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-1.5 text-xs text-neutral-200 focus:border-blue-500 outline-none"
            >
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Arrivals</option>
              <option value="bestselling">Best Sellers</option>
            </select>
          </div>

          {/* Grid / List view toggle */}
          <div className="flex items-center bg-neutral-900 border border-neutral-800 rounded-xl p-0.5">
            <button
              onClick={() => setLayoutMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                layoutMode === 'grid' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'
              }`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLayoutMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                layoutMode === 'list' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'
              }`}
              title="List View"
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-neutral-500 font-medium mr-1">Active Filters:</span>
          {searchFilter.query && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-900/30 border border-blue-700/50 text-blue-300 text-xs font-medium">
              &ldquo;{searchFilter.query}&rdquo;
              <button
                onClick={() => setSearchFilter((prev) => ({ ...prev, query: '' }))}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {searchFilter.category && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-medium">
              Category: {categories.find((c) => c.slug === searchFilter.category)?.name || searchFilter.category}
              <button
                onClick={() => setSearchFilter((prev) => ({ ...prev, category: '' }))}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {searchFilter.brand && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-medium">
              Brand: {brands.find((b) => b.slug === searchFilter.brand)?.name || searchFilter.brand}
              <button
                onClick={() => setSearchFilter((prev) => ({ ...prev, brand: '' }))}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {(searchFilter.minPrice !== undefined || searchFilter.maxPrice !== undefined) && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-medium">
              Price: ${searchFilter.minPrice || 0} - ${searchFilter.maxPrice || 'Any'}
              <button
                onClick={() => {
                  setMinPriceInput('');
                  setMaxPriceInput('');
                  setSearchFilter((prev) => ({ ...prev, minPrice: undefined, maxPrice: undefined }));
                }}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {searchFilter.rating && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-medium">
              Rating: {searchFilter.rating}+ Stars
              <button
                onClick={() => setSearchFilter((prev) => ({ ...prev, rating: undefined }))}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            onClick={handleClearFilters}
            className="text-xs text-rose-400 hover:text-rose-300 ml-2 font-medium flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Reset all
          </button>
        </div>
      )}

      {/* Main Layout: Sidebar Filters + Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Sidebar Filters */}
        <aside
          className={`${
            mobileFilterOpen ? 'block' : 'hidden'
          } md:block md:col-span-1 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-6 sticky top-24`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-400" />
              Filters
            </h3>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-[11px] text-neutral-400 hover:text-white transition-colors"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2.5">
              Categories
            </h4>
            <div className="space-y-1">
              <button
                onClick={() => setSearchFilter((prev) => ({ ...prev, category: '' }))}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                  !searchFilter.category
                    ? 'bg-blue-600/20 text-blue-400 font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                }`}
              >
                <span>All Categories</span>
                {!searchFilter.category && <Check className="w-3.5 h-3.5" />}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() =>
                    setSearchFilter((prev) => ({
                      ...prev,
                      category: prev.category === cat.slug ? '' : cat.slug,
                    }))
                  }
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                    searchFilter.category === cat.slug
                      ? 'bg-blue-600/20 text-blue-400 font-semibold'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[10px] text-neutral-500">{cat.product_count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div>
            <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2.5">
              Price Range ($)
            </h4>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-neutral-950 border border-neutral-800 rounded-lg text-white focus:border-blue-500 outline-none"
              />
              <span className="text-neutral-600">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-neutral-950 border border-neutral-800 rounded-lg text-white focus:border-blue-500 outline-none"
              />
            </div>
            <button
              onClick={handlePriceFilterApply}
              className="w-full mt-2 py-1.5 bg-neutral-800 hover:bg-neutral-750 text-white rounded-lg text-xs font-medium transition-colors border border-neutral-700"
            >
              Apply Price
            </button>
          </div>

          {/* Brands */}
          <div>
            <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2.5">
              Brand
            </h4>
            <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
              {brands.map((b) => (
                <button
                  key={b.id}
                  onClick={() =>
                    setSearchFilter((prev) => ({
                      ...prev,
                      brand: prev.brand === b.slug ? '' : b.slug,
                    }))
                  }
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                    searchFilter.brand === b.slug
                      ? 'bg-blue-600/20 text-blue-400 font-semibold'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  <span>{b.name}</span>
                  {searchFilter.brand === b.slug && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Filter */}
          <div>
            <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2.5">
              Customer Rating
            </h4>
            <div className="space-y-1">
              {[4.5, 4.0, 3.5].map((stars) => (
                <button
                  key={stars}
                  onClick={() =>
                    setSearchFilter((prev) => ({
                      ...prev,
                      rating: prev.rating === stars ? undefined : stars,
                    }))
                  }
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                    searchFilter.rating === stars
                      ? 'bg-amber-500/20 text-amber-300 font-semibold'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{stars}+ Stars & above</span>
                  </div>
                  {searchFilter.rating === stars && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>

          {/* In Stock Only Checkbox */}
          <div className="pt-2 border-t border-neutral-800">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-neutral-300">
              <input
                type="checkbox"
                checked={Boolean(searchFilter.inStock)}
                onChange={(e) =>
                  setSearchFilter((prev) => ({ ...prev, inStock: e.target.checked }))
                }
                className="w-4 h-4 rounded bg-neutral-950 border-neutral-700 text-blue-600 focus:ring-0 cursor-pointer"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid / List Display */}
        <div className="md:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 bg-neutral-900 border border-neutral-800 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-neutral-400">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">No products found</h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                No catalog items matched your current filter selection. Try clearing specific filters or search keywords.
              </p>
              <button
                onClick={handleClearFilters}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : layoutMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} variant="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} variant="horizontal" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
