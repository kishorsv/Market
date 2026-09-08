import {
  User,
  Product,
  Category,
  Brand,
  CartDetails,
  Order,
  WishlistItem,
} from '../types/marketplace';

const TOKEN_KEY = 'market_session_token';
const CART_SESSION_KEY = 'market_cart_session_id';

function getSessionToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function setSessionToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function getCartSessionId(): string {
  let id = localStorage.getItem(CART_SESSION_KEY);
  if (!id) {
    id = 'guest_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem(CART_SESSION_KEY, id);
  }
  return id;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getSessionToken();
  const cartSession = getCartSessionId();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-cart-session': cartSession,
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }
  return data;
}

export const marketApi = {
  // Session & Auth
  getToken: getSessionToken,
  setToken: setSessionToken,

  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const data = await request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setSessionToken(data.token);
    return data;
  },

  async register(payload: {
    email: string;
    password: string;
    name: string;
    role?: 'CUSTOMER' | 'SELLER';
    phone?: string;
    address?: string;
    storeName?: string;
  }): Promise<{ user: User; token: string }> {
    const data = await request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSessionToken(data.token);
    return data;
  },

  async getCurrentUser(): Promise<User | null> {
    const token = getSessionToken();
    if (!token) return null;
    try {
      const data = await request<{ user: User }>('/auth/me');
      return data.user;
    } catch {
      setSessionToken(null);
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {}
    setSessionToken(null);
  },

  async updateProfile(profile: Partial<User>): Promise<{ user: User }> {
    return request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  // Products & Categories
  async getProducts(params: {
    search?: string;
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    rating?: number;
    inStock?: boolean;
    featured?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<{ products: Product[]; pagination: { total: number; page: number; limit: number; totalPages: number } }> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.brand) query.set('brand', params.brand);
    if (params.minPrice !== undefined) query.set('minPrice', params.minPrice.toString());
    if (params.maxPrice !== undefined) query.set('maxPrice', params.maxPrice.toString());
    if (params.rating !== undefined) query.set('rating', params.rating.toString());
    if (params.inStock) query.set('inStock', 'true');
    if (params.featured) query.set('featured', 'true');
    if (params.sort) query.set('sort', params.sort);
    if (params.page) query.set('page', params.page.toString());
    if (params.limit) query.set('limit', params.limit.toString());

    return request(`/products?${query.toString()}`);
  },

  async getProduct(slugOrId: string): Promise<Product> {
    return request(`/products/detail/${slugOrId}`);
  },

  async getCategories(): Promise<Category[]> {
    return request('/categories');
  },

  async getBrands(): Promise<Brand[]> {
    return request('/brands');
  },

  async getSearchSuggestions(query: string): Promise<Array<{ id: string; title: string; slug: string; price: number; image: string }>> {
    return request(`/search/suggest?q=${encodeURIComponent(query)}`);
  },

  // Cart
  async getCart(): Promise<CartDetails> {
    return request('/cart');
  },

  async addToCart(productId: string, variantId?: string, quantity: number = 1): Promise<CartDetails> {
    return request('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, variantId, quantity }),
    });
  },

  async updateCartQuantity(itemId: string, quantity: number): Promise<CartDetails> {
    return request(`/cart/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  },

  async removeCartItem(itemId: string): Promise<CartDetails> {
    return request(`/cart/items/${itemId}`, {
      method: 'DELETE',
    });
  },

  async clearCart(): Promise<CartDetails> {
    return request('/cart', {
      method: 'DELETE',
    });
  },

  async applyCoupon(code: string): Promise<CartDetails> {
    return request('/cart/coupon', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  async removeCoupon(): Promise<CartDetails> {
    return request('/cart/coupon', {
      method: 'DELETE',
    });
  },

  // Wishlist
  async getWishlist(): Promise<WishlistItem[]> {
    return request('/wishlist');
  },

  async toggleWishlist(productId: string): Promise<{ inWishlist: boolean; productId: string }> {
    return request('/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  async moveWishlistToCart(productId: string): Promise<WishlistItem[]> {
    return request('/wishlist/move-to-cart', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  // Checkout & Orders
  async createOrder(data: {
    shippingAddress: any;
    billingAddress?: any;
    deliveryMethod?: string;
    paymentMethod?: string;
  }): Promise<{ success: boolean; order: Order }> {
    return request('/checkout/order', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getOrders(): Promise<Order[]> {
    return request('/orders');
  },

  async getOrder(orderId: string): Promise<Order> {
    return request(`/orders/${orderId}`);
  },

  async cancelOrder(orderId: string, reason?: string): Promise<{ success: boolean; order: Order }> {
    return request(`/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async returnOrder(orderId: string, reason: string): Promise<{ success: boolean; order: Order }> {
    return request(`/orders/${orderId}/return`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  // Seller
  async getSellerDashboard(): Promise<any> {
    return request('/seller/dashboard');
  },

  async getSellerProducts(): Promise<any[]> {
    return request('/seller/products');
  },

  async createSellerProduct(productData: any): Promise<any> {
    return request('/seller/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  async adjustInventory(variantId: string, newStock: number, reason?: string): Promise<any> {
    return request('/seller/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({ variantId, newStock, reason }),
    });
  },

  async requestPayout(amount?: number): Promise<any> {
    return request('/seller/payout', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  // Admin
  async getAdminOverview(): Promise<any> {
    return request('/admin/overview');
  },

  async getAdminProducts(): Promise<any[]> {
    return request('/admin/products');
  },

  async setProductStatus(productId: string, status: string): Promise<any> {
    return request(`/admin/products/${productId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async toggleProductFeatured(productId: string): Promise<any> {
    return request(`/admin/products/${productId}/featured`, {
      method: 'PUT',
    });
  },

  async getAdminOrders(): Promise<any[]> {
    return request('/admin/orders');
  },

  async updateOrderStatus(orderId: string, status: string, note?: string): Promise<any> {
    return request(`/admin/orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, note }),
    });
  },

  async getAdminSellers(): Promise<any[]> {
    return request('/admin/sellers');
  },

  async setSellerStatus(sellerId: string, status: string): Promise<any> {
    return request(`/admin/sellers/${sellerId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async getAdminCustomers(): Promise<any[]> {
    return request('/admin/customers');
  },

  async getAdminCoupons(): Promise<any[]> {
    return request('/admin/coupons');
  },

  async createAdminCoupon(coupon: any): Promise<any> {
    return request('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(coupon),
    });
  },

  async deleteAdminCoupon(couponId: string): Promise<any> {
    return request(`/admin/coupons/${couponId}`, {
      method: 'DELETE',
    });
  },

  async getAdminReviews(): Promise<any[]> {
    return request('/admin/reviews');
  },

  async setReviewStatus(reviewId: string, status: string): Promise<any> {
    return request(`/admin/reviews/${reviewId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async getAuditLogs(): Promise<any[]> {
    return request('/admin/audit-logs');
  },

  // AI
  async chatAssistant(message: string, history: Array<{ role: 'user' | 'assistant'; text: string }>): Promise<{ reply: string; suggestedProducts: any[] }> {
    return request('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
  },

  async parseNlSearch(query: string): Promise<{ search: string; category?: string; brand?: string; minPrice?: number; maxPrice?: number; isAiParsed: boolean }> {
    return request('/ai/nl-search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  async getReviewSummary(productId: string): Promise<{ summary: string; pros: string[]; cons: string[]; sentimentScore: number }> {
    return request(`/ai/reviews/summary/${productId}`);
  },

  async generateDescription(title: string, category: string, features?: string[]): Promise<{ description: string }> {
    return request('/ai/generate-description', {
      method: 'POST',
      body: JSON.stringify({ title, category, features: features || [] }),
    });
  },

  async createCoupon(coupon: any): Promise<any> {
    return this.createAdminCoupon(coupon);
  },

  async updateSellerInventory(productId: string | number, newStock: number, reason?: string): Promise<any> {
    return this.adjustInventory(String(productId), newStock, reason);
  },

  async askAiAssistant(message: string, history?: any[]): Promise<{ reply: string; recommendedProducts: any[] }> {
    const formattedHistory = (history || []).map((h: any) => ({
      role: (h.role === 'ai' || h.role === 'assistant') ? 'assistant' : 'user',
      text: h.text || h.content || '',
    }));
    const res = await this.chatAssistant(message, formattedHistory);
    return {
      reply: res.reply,
      recommendedProducts: res.suggestedProducts || [],
    };
  },

  async generateProductDescription(title: string, category: string, features?: string[]): Promise<{ description: string; suggestedTags?: string[] }> {
    const res = await this.generateDescription(title, category, features || []);
    return {
      description: res.description,
      suggestedTags: ['tech', 'flagship', 'pro'],
    };
  },
};
