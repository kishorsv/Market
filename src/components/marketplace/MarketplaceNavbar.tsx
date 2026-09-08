import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  Heart,
  User as UserIcon,
  Sparkles,
  Shield,
  Store,
  SlidersHorizontal,
  ChevronDown,
  Package,
  LogOut,
  ArrowRight,
  TrendingUp,
  X,
  Check,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';

export const MarketplaceNavbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    marketView,
    setMarketView,
    cart,
    setIsCartOpen,
    wishlist,
    user,
    logout,
    switchDemoRole,
    categories,
    searchFilter,
    setSearchFilter,
    executeNlSearch,
    setIsAiConciergeOpen,
    navigateToProduct,
  } = useMarketplace();

  const [searchInput, setSearchInput] = useState(searchFilter.query);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Sync search input with filter query
  useEffect(() => {
    setSearchInput(searchFilter.query);
  }, [searchFilter.query]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch search suggestions
  useEffect(() => {
    if (!searchInput.trim() || searchInput.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await marketApi.getSearchSuggestions(searchInput);
        setSuggestions(results);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (!searchInput.trim()) return;

    // Check if query looks like natural language (contains under, for, best, with, etc.)
    const isNl = /(under|below|for|best|cheap|good|with|shoes|laptop|gear|budget|\$)/i.test(searchInput);
    if (isNl) {
      executeNlSearch(searchInput);
    } else {
      setSearchFilter((prev) => ({ ...prev, query: searchInput }));
      setMarketView('catalog');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur border-b border-neutral-800 text-neutral-100">
      {/* Top Banner: Mode & Demo Role Switcher */}
      <div className="bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 px-4 py-1.5 border-b border-neutral-800 text-xs text-neutral-400">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Marketplace v2.4 Active
            </span>
            <span className="hidden sm:inline text-neutral-600">•</span>
            <span className="hidden sm:inline text-neutral-400">
              Free Express Shipping on orders over $100 with code <strong className="text-white">FREESHIP</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Persona Switcher Buttons for immediate evaluation */}
            <div className="flex items-center gap-1 bg-neutral-800/80 p-0.5 rounded-lg border border-neutral-700/60">
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider px-2 font-semibold">
                Role:
              </span>
              <button
                onClick={() => switchDemoRole('CUSTOMER')}
                className={`px-2 py-0.5 text-xs rounded font-medium transition-all ${
                  user?.role === 'CUSTOMER'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="Switch to Buyer Persona"
              >
                Buyer
              </button>
              <button
                onClick={() => switchDemoRole('SELLER')}
                className={`px-2 py-0.5 text-xs rounded font-medium transition-all ${
                  user?.role === 'SELLER'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="Switch to Verified Merchant Persona"
              >
                Seller
              </button>
              <button
                onClick={() => switchDemoRole('ADMIN')}
                className={`px-2 py-0.5 text-xs rounded font-medium transition-all ${
                  user?.role === 'ADMIN'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="Switch to Platform Admin Persona"
              >
                Admin
              </button>
            </div>

            {/* Platform Tab Switcher: Store vs Stock Engine */}
            <div className="flex items-center bg-neutral-800 rounded-lg p-0.5 border border-neutral-700">
              <button
                onClick={() => setActiveTab('store')}
                className={`px-2.5 py-0.5 text-xs rounded-md font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'store'
                    ? 'bg-neutral-700 text-white font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Store className="w-3 h-3" />
                Store
              </button>
              <button
                onClick={() => setActiveTab('stocks')}
                className={`px-2.5 py-0.5 text-xs rounded-md font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'stocks'
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <TrendingUp className="w-3 h-3 text-blue-300" />
                Stock Engine
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Category Button */}
          <div className="flex items-center gap-5">
            <button
              onClick={() => {
                setMarketView('explore');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2.5 group text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
                M
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-lg tracking-tight text-white">MARKET</span>
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded">
                    PRO
                  </span>
                </div>
                <p className="text-[10px] text-neutral-400 tracking-wider font-medium">FULL-STACK MARKETPLACE</p>
              </div>
            </button>

            {/* Category Dropdown */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-750 text-xs font-medium text-neutral-200 hover:text-white transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400" />
                Categories
                <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform ${isCategoryMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isCategoryMenuOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-neutral-900 border border-neutral-750 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-1 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider border-b border-neutral-800">
                    Browse Categories
                  </div>
                  <button
                    onClick={() => {
                      setSearchFilter((prev) => ({ ...prev, category: '' }));
                      setMarketView('catalog');
                      setIsCategoryMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 flex items-center justify-between"
                  >
                    <span>All Products</span>
                    <ArrowRight className="w-3 h-3 text-neutral-500" />
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSearchFilter((prev) => ({ ...prev, category: cat.slug }));
                        setMarketView('catalog');
                        setIsCategoryMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 flex items-center justify-between"
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] text-neutral-500 bg-neutral-800 px-1.5 py-0.5 rounded">
                        {cat.product_count || 0}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center Search Bar with AI Smart Parsing */}
          <div ref={searchRef} className="flex-1 max-w-xl relative">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-neutral-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                placeholder="Search products or try 'noise canceling headphones under $350'..."
                className="w-full pl-10 pr-24 py-2 text-xs bg-neutral-950 border border-neutral-750 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-neutral-100 placeholder-neutral-500 outline-none transition-all"
              />
              <div className="absolute right-1.5 flex items-center gap-1">
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setSuggestions([]);
                    }}
                    className="p-1 text-neutral-400 hover:text-neutral-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-medium rounded-lg transition-colors border border-neutral-700 flex items-center gap-1"
                  title="Run AI Search"
                >
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </div>
            </form>

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full mt-1.5 w-full bg-neutral-900 border border-neutral-750 rounded-xl shadow-2xl py-2 z-50 overflow-hidden">
                <div className="px-3 py-1 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center justify-between border-b border-neutral-800">
                  <span>Product Suggestions</span>
                  <span className="text-[10px] text-blue-400 font-normal">Real-time Catalog</span>
                </div>
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setShowSuggestions(false);
                      navigateToProduct(item.slug);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-neutral-800 flex items-center gap-3 transition-colors group"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-9 h-9 object-cover rounded-lg border border-neutral-700 bg-neutral-950 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-neutral-200 group-hover:text-blue-400 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-bold text-white">${item.price.toFixed(2)}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-neutral-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Action Icons & User Profile */}
          <div className="flex items-center gap-3">
            {/* AI Concierge Trigger */}
            <button
              onClick={() => setIsAiConciergeOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 border border-blue-500/40 text-blue-300 hover:text-blue-200 rounded-xl text-xs font-semibold transition-all shadow-sm group"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400 group-hover:rotate-12 transition-transform" />
              <span className="hidden lg:inline">AI Concierge</span>
            </button>

            {/* Wishlist Button */}
            <button
              onClick={() => setMarketView('wishlist')}
              className="relative p-2 text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-xl transition-colors"
              title="Saved Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-xl transition-colors flex items-center gap-1.5"
              title="Shopping Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cart.itemCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </button>

            {/* User Account / Role Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 p-1.5 pl-2 rounded-xl bg-neutral-800/90 hover:bg-neutral-800 border border-neutral-750 transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-xs">
                  {user ? user.name[0] : <UserIcon className="w-3.5 h-3.5" />}
                </div>
                <span className="text-xs font-medium text-neutral-200 hidden sm:inline max-w-[100px] truncate">
                  {user ? user.name.split(' ')[0] : 'Sign In'}
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-400" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-neutral-900 border border-neutral-750 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {user ? (
                    <>
                      <div className="px-4 py-2 border-b border-neutral-800">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-white">{user.name}</p>
                          <span
                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              user.role === 'ADMIN'
                                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                : user.role === 'SELLER'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            }`}
                          >
                            {user.role}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 truncate mt-0.5">{user.email}</p>
                      </div>

                      <div className="py-1">
                        <button
                          onClick={() => {
                            setMarketView('orders');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 flex items-center gap-2.5"
                        >
                          <Package className="w-4 h-4 text-neutral-400" />
                          My Orders & Tracking
                        </button>

                        <button
                          onClick={() => {
                            setMarketView('wishlist');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 flex items-center gap-2.5"
                        >
                          <Heart className="w-4 h-4 text-neutral-400" />
                          Saved Wishlist ({wishlist.length})
                        </button>

                        {(user.role === 'SELLER' || user.role === 'ADMIN') && (
                          <button
                            onClick={() => {
                              setMarketView('seller');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-emerald-300 hover:text-emerald-200 hover:bg-neutral-800 flex items-center gap-2.5"
                          >
                            <Store className="w-4 h-4 text-emerald-400" />
                            Seller Merchant Hub
                          </button>
                        )}

                        {user.role === 'ADMIN' && (
                          <button
                            onClick={() => {
                              setMarketView('admin');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-purple-300 hover:text-purple-200 hover:bg-neutral-800 flex items-center gap-2.5"
                          >
                            <Shield className="w-4 h-4 text-purple-400" />
                            Admin Command Center
                          </button>
                        )}
                      </div>

                      <div className="border-t border-neutral-800 pt-1 mt-1">
                        <button
                          onClick={() => {
                            logout();
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-neutral-800 flex items-center gap-2.5"
                        >
                          <LogOut className="w-4 h-4 text-rose-400" />
                          Sign Out
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-3">
                      <p className="text-xs text-neutral-300 mb-3">Sign in to manage orders, wishlist, and seller tools.</p>
                      <button
                        onClick={() => {
                          setMarketView('auth');
                          setIsUserMenuOpen(false);
                        }}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-md transition-colors"
                      >
                        Sign In / Register
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
