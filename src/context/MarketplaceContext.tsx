import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  UserRole,
  CartDetails,
  WishlistItem,
  Category,
  Brand,
  Order,
} from '../types/marketplace';
import { marketApi } from '../services/marketplaceApi';

export type MarketplaceView =
  | 'explore'
  | 'catalog'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'order-detail'
  | 'wishlist'
  | 'seller'
  | 'admin'
  | 'auth';

export interface SearchFilterState {
  query: string;
  category: string;
  brand: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock?: boolean;
  featured?: boolean;
  sort: string;
}

interface MarketplaceContextType {
  activeTab: 'store' | 'stocks';
  setActiveTab: (tab: 'store' | 'stocks') => void;
  marketView: MarketplaceView;
  setMarketView: (view: MarketplaceView) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  user: User | null;
  isAuthenticated: boolean;
  cart: CartDetails;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  wishlist: WishlistItem[];
  categories: Category[];
  brands: Brand[];
  searchFilter: SearchFilterState;
  setSearchFilter: React.Dispatch<React.SetStateAction<SearchFilterState>>;
  isAiConciergeOpen: boolean;
  setIsAiConciergeOpen: (open: boolean) => void;
  
  // Actions
  navigateToProduct: (slugOrId: string) => void;
  navigateToOrder: (orderId: string) => void;
  addToCart: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<string | void>;
  removeCoupon: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  moveWishlistToCart: (productId: string) => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  executeNlSearch: (query: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  toastMessage: { text: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const defaultCart: CartDetails = {
  cartId: '',
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  shippingFee: 0,
  taxAmount: 0,
  total: 0,
};

const initialSearchFilter: SearchFilterState = {
  query: '',
  category: '',
  brand: '',
  sort: 'featured',
};

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<'store' | 'stocks'>('store');
  const [marketView, setMarketView] = useState<MarketplaceView>('explore');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartDetails>(defaultCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [searchFilter, setSearchFilter] = useState<SearchFilterState>(initialSearchFilter);
  const [isAiConciergeOpen, setIsAiConciergeOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((cur) => (cur?.text === text ? null : cur));
    }, 3500);
  }, []);

  // Initialize Session
  useEffect(() => {
    const initSession = async () => {
      try {
        const currentUser = await marketApi.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
        } else {
          // Auto-login default demo customer for rich out-of-the-box experience
          try {
            const res = await marketApi.login('customer@market.com', 'password123');
            setUser(res.user);
          } catch {}
        }
      } catch {
        setUser(null);
      }
    };
    initSession();
  }, []);

  // Fetch Categories & Brands
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [cats, brs] = await Promise.all([marketApi.getCategories(), marketApi.getBrands()]);
        setCategories(cats);
        setBrands(brs);
      } catch (err) {
        console.error('Failed to load categories/brands:', err);
      }
    };
    loadMetadata();
  }, []);

  // Refresh Cart
  const refreshCart = useCallback(async () => {
    try {
      const data = await marketApi.getCart();
      setCart(data);
    } catch (err) {
      console.error('Failed to refresh cart:', err);
    }
  }, []);

  // Refresh Wishlist
  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlist([]);
      return;
    }
    try {
      const items = await marketApi.getWishlist();
      setWishlist(items);
    } catch {
      setWishlist([]);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [user, refreshCart, refreshWishlist]);

  // Real-time SSE listener
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/realtime/events');
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'inventory_updated') {
            refreshCart();
          } else if (payload.type === 'order_placed') {
            refreshCart();
            showToast('New order successfully recorded in real-time!', 'success');
          }
        } catch {}
      };
    } catch {}

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [refreshCart, showToast]);

  const navigateToProduct = (slugOrId: string) => {
    setSelectedProductId(slugOrId);
    setMarketView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setMarketView('order-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = async (productId: string, variantId?: string, quantity: number = 1) => {
    try {
      const updated = await marketApi.addToCart(productId, variantId, quantity);
      setCart(updated);
      showToast('Added to your shopping cart!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Could not add item to cart', 'error');
      throw err;
    }
  };

  const updateCartQuantity = async (itemId: string, quantity: number) => {
    try {
      const updated = await marketApi.updateCartQuantity(itemId, quantity);
      setCart(updated);
    } catch (err: any) {
      showToast(err.message || 'Failed to update item quantity', 'error');
    }
  };

  const removeCartItem = async (itemId: string) => {
    try {
      const updated = await marketApi.removeCartItem(itemId);
      setCart(updated);
      showToast('Item removed from cart', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to remove item', 'error');
    }
  };

  const clearCart = async () => {
    try {
      const updated = await marketApi.clearCart();
      setCart(updated);
      showToast('Cart cleared', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear cart', 'error');
    }
  };

  const applyCoupon = async (code: string) => {
    try {
      const updated = await marketApi.applyCoupon(code);
      setCart(updated);
      showToast(`Coupon "${code.toUpperCase()}" applied successfully!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Invalid coupon code', 'error');
      throw err;
    }
  };

  const removeCoupon = async () => {
    try {
      const updated = await marketApi.removeCoupon();
      setCart(updated);
      showToast('Coupon removed', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to remove coupon', 'error');
    }
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      showToast('Please sign in to save items to your wishlist', 'info');
      setMarketView('auth');
      return;
    }
    try {
      const res = await marketApi.toggleWishlist(productId);
      await refreshWishlist();
      showToast(res.inWishlist ? 'Saved to your wishlist' : 'Removed from wishlist', 'success');
    } catch (err: any) {
      showToast(err.message || 'Wishlist error', 'error');
    }
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.id === productId);
  };

  const moveWishlistToCart = async (productId: string) => {
    try {
      const updatedWishlist = await marketApi.moveWishlistToCart(productId);
      setWishlist(updatedWishlist);
      await refreshCart();
      showToast('Moved item from wishlist to cart!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to move to cart', 'error');
    }
  };

  const login = async (email: string, pass: string) => {
    const res = await marketApi.login(email, pass);
    setUser(res.user);
    showToast(`Welcome back, ${res.user.name}!`, 'success');
    setMarketView('explore');
  };

  const register = async (payload: any) => {
    const res = await marketApi.register(payload);
    setUser(res.user);
    showToast(`Account created! Welcome, ${res.user.name}`, 'success');
    setMarketView('explore');
  };

  const logout = async () => {
    await marketApi.logout();
    setUser(null);
    setCart(defaultCart);
    setWishlist([]);
    showToast('Signed out successfully', 'info');
    setMarketView('explore');
  };

  const switchDemoRole = async (role: UserRole) => {
    try {
      let email = 'customer@market.com';
      let password = 'password123';
      if (role === 'SELLER') {
        email = 'seller@market.com';
        password = 'seller123';
      } else if (role === 'ADMIN') {
        email = 'admin@market.com';
        password = 'admin123';
      }

      const res = await marketApi.login(email, password);
      setUser(res.user);
      showToast(`Switched active persona to ${role}: ${res.user.name}`, 'success');

      if (role === 'SELLER') setMarketView('seller');
      else if (role === 'ADMIN') setMarketView('admin');
      else setMarketView('explore');
    } catch (err: any) {
      showToast('Role switch failed: ' + err.message, 'error');
    }
  };

  const executeNlSearch = async (query: string) => {
    try {
      showToast('AI analyzing natural language search...', 'info');
      const parsed = await marketApi.parseNlSearch(query);
      setSearchFilter({
        query: parsed.search || '',
        category: parsed.category || '',
        brand: parsed.brand || '',
        maxPrice: parsed.maxPrice,
        sort: 'featured',
      });
      setMarketView('catalog');
      if (parsed.isAiParsed) {
        showToast(`AI matched filters: ${parsed.category || ''} ${parsed.maxPrice ? `< $${parsed.maxPrice}` : ''}`, 'success');
      }
    } catch {
      setSearchFilter((prev) => ({ ...prev, query }));
      setMarketView('catalog');
    }
  };

  return (
    <MarketplaceContext.Provider
      value={{
        activeTab,
        setActiveTab,
        marketView,
        setMarketView,
        selectedProductId,
        setSelectedProductId,
        selectedOrderId,
        setSelectedOrderId,
        user,
        isAuthenticated: !!user,
        cart,
        isCartOpen,
        setIsCartOpen,
        wishlist,
        categories,
        brands,
        searchFilter,
        setSearchFilter,
        isAiConciergeOpen,
        setIsAiConciergeOpen,
        navigateToProduct,
        navigateToOrder,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
        isInWishlist,
        moveWishlistToCart,
        login,
        register,
        logout,
        switchDemoRole,
        executeNlSearch,
        refreshCart,
        refreshWishlist,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = () => {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return context;
};
