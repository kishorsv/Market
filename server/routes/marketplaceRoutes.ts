import { Router } from 'express';
import {
  registerUser,
  loginUser,
  destroySession,
  getUserByToken,
  updateUserProfile,
  requireAuth,
  requireRole,
} from '../services/authService.js';
import {
  getProducts,
  getProductBySlugOrId,
  getCategories,
  getBrands,
  getSearchSuggestions,
} from '../services/productService.js';
import {
  getCartDetails,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
  applyCouponToCart,
  removeCouponFromCart,
} from '../services/cartService.js';
import {
  getWishlist,
  toggleWishlist,
  moveWishlistItemToCart,
} from '../services/wishlistService.js';
import {
  createOrderFromCart,
  getUserOrders,
  getOrderDetails,
  updateOrderStatus,
  cancelOrder,
  requestOrderReturn,
} from '../services/orderService.js';
import {
  getSellerDashboard,
  getSellerProducts,
  createSellerProduct,
  adjustInventoryStock,
  requestSellerPayout,
} from '../services/sellerService.js';
import {
  getAdminOverview,
  getAllAdminOrders,
  getAllAdminProducts,
  setProductStatus,
  toggleProductFeatured,
  getAllAdminSellers,
  setSellerStatus,
  setSellerCommission,
  getAllAdminCustomers,
  getAllAdminCoupons,
  createAdminCoupon,
  deleteAdminCoupon,
  getAllAdminReviews,
  setReviewStatus,
  getAuditLogs,
} from '../services/adminService.js';
import {
  parseNaturalLanguageSearch,
  chatShoppingAssistant,
  summarizeProductReviews,
  generateProductDescription,
} from '../services/aiMarketService.js';
import { registerSSEClient } from '../services/realtimeService.js';

export const marketplaceRouter = Router();

// Helper to extract session token from authorization header or query
function extractToken(req: any): string {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return auth.slice(7);
  return req.query?.auth_token || req.headers['x-session-token'] || '';
}

function getSessionUser(req: any) {
  const token = extractToken(req);
  if (!token) return null;
  return getUserByToken(token);
}

// ----------------------------------------------------
// 1. AUTHENTICATION & PROFILE
// ----------------------------------------------------
marketplaceRouter.post('/auth/register', (req, res) => {
  try {
    const { email, password, name, role, phone, address, storeName } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required.' });
    }
    const result = registerUser({ email, password, name, role, phone, address, storeName });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Registration failed' });
  }
});

marketplaceRouter.post('/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const result = loginUser(email, password);
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err.message || 'Login failed' });
  }
});

marketplaceRouter.get('/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user });
});

marketplaceRouter.post('/auth/logout', (req, res) => {
  const token = extractToken(req);
  if (token) destroySession(token);
  res.json({ success: true });
});

marketplaceRouter.put('/auth/profile', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  try {
    updateUserProfile(user.id, req.body);
    const updated = getUserByToken(extractToken(req));
    res.json({ success: true, user: updated });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 2. PRODUCTS & CATEGORIES
// ----------------------------------------------------
marketplaceRouter.get('/products', (req, res) => {
  try {
    const params = {
      search: req.query.search as string,
      category: req.query.category as string,
      brand: req.query.brand as string,
      minPrice: req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined,
      maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined,
      rating: req.query.rating ? parseFloat(req.query.rating as string) : undefined,
      inStock: req.query.inStock === 'true',
      featured: req.query.featured === 'true',
      sort: req.query.sort as any,
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 16,
    };
    const result = getProducts(params);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/products/detail/:slugOrId', (req, res) => {
  try {
    const product = getProductBySlugOrId(req.params.slugOrId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/categories', (req, res) => {
  try {
    res.json(getCategories());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/brands', (req, res) => {
  try {
    res.json(getBrands());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/search/suggest', (req, res) => {
  try {
    const q = (req.query.q as string) || '';
    res.json(getSearchSuggestions(q));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 3. CART
// ----------------------------------------------------
marketplaceRouter.get('/cart', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || (req.query.sessionId as string);
  try {
    const cart = getCartDetails(user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/cart/items', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || req.body.sessionId;
  try {
    const { productId, variantId, quantity } = req.body;
    if (!productId) return res.status(400).json({ error: 'productId is required' });
    const cart = addToCart({
      userId: user?.id,
      sessionId,
      productId,
      variantId,
      quantity: quantity || 1,
    });
    res.json(cart);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.put('/cart/items/:id', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || (req.query.sessionId as string);
  try {
    const { quantity } = req.body;
    const cart = updateCartItemQuantity(req.params.id, quantity, user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.delete('/cart/items/:id', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || (req.query.sessionId as string);
  try {
    const cart = removeCartItem(req.params.id, user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.delete('/cart', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || (req.query.sessionId as string);
  try {
    const cart = clearCart(user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/cart/coupon', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || req.body.sessionId;
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Coupon code required' });
    const cart = applyCouponToCart(code, user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.delete('/cart/coupon', (req, res) => {
  const user = getSessionUser(req);
  const sessionId = (req.headers['x-cart-session'] as string) || (req.query.sessionId as string);
  try {
    const cart = removeCouponFromCart(user?.id, sessionId);
    res.json(cart);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 4. WISHLIST
// ----------------------------------------------------
marketplaceRouter.get('/wishlist', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    res.json(getWishlist(user.id));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/wishlist/toggle', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ error: 'productId is required' });
    res.json(toggleWishlist(user.id, productId));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.post('/wishlist/move-to-cart', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    const { productId } = req.body;
    res.json(moveWishlistItemToCart(user.id, productId));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 5. CHECKOUT & ORDERS
// ----------------------------------------------------
marketplaceRouter.post('/checkout/order', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to place your order.' });

  try {
    const { shippingAddress, billingAddress, deliveryMethod, paymentMethod } = req.body;
    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.addressLine1 || !shippingAddress.city) {
      return res.status(400).json({ error: 'Complete shipping address is required.' });
    }

    const order = createOrderFromCart({
      userId: user.id,
      shippingAddress,
      billingAddress,
      deliveryMethod,
      paymentMethod,
    });
    res.json({ success: true, order });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/orders', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    res.json(getUserOrders(user.id));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/orders/:id', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    const order = getOrderDetails(req.params.id, user.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/orders/:id/cancel', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    const order = cancelOrder(req.params.id, user.id, req.body.reason);
    res.json({ success: true, order });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.post('/orders/:id/return', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  try {
    const order = requestOrderReturn(req.params.id, user.id, req.body.reason || 'Item return requested');
    res.json({ success: true, order });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 6. SELLER PORTAL
// ----------------------------------------------------
marketplaceRouter.get('/seller/dashboard', (req, res) => {
  const user = getSessionUser(req);
  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Seller privileges required' });
  }
  try {
    res.json(getSellerDashboard(user.id));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/seller/products', (req, res) => {
  const user = getSessionUser(req);
  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Seller privileges required' });
  }
  try {
    res.json(getSellerProducts(user.id));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.post('/seller/products', (req, res) => {
  const user = getSessionUser(req);
  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Seller privileges required' });
  }
  try {
    const result = createSellerProduct(user.id, req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.post('/seller/inventory/adjust', (req, res) => {
  const user = getSessionUser(req);
  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Seller privileges required' });
  }
  try {
    const { variantId, newStock, reason } = req.body;
    res.json(adjustInventoryStock(user.id, variantId, parseInt(newStock, 10), reason));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.post('/seller/payout', (req, res) => {
  const user = getSessionUser(req);
  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Seller privileges required' });
  }
  try {
    res.json(requestSellerPayout(user.id, req.body.amount));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 7. ADMIN COMMAND CENTER
// ----------------------------------------------------
marketplaceRouter.get('/admin/overview', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAdminOverview());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/products', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminProducts());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/products/:id/status', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(setProductStatus(req.params.id, req.body.status));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/products/:id/featured', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(toggleProductFeatured(req.params.id));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/orders', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminOrders());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/orders/:id/status', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(updateOrderStatus(req.params.id, req.body.status, req.body.note));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/sellers', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminSellers());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/sellers/:id/status', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(setSellerStatus(req.params.id, req.body.status));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/sellers/:id/commission', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(setSellerCommission(req.params.id, parseFloat(req.body.commissionRate)));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/customers', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminCustomers());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/coupons', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminCoupons());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/admin/coupons', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(createAdminCoupon(req.body));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.delete('/admin/coupons/:id', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(deleteAdminCoupon(req.params.id));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/reviews', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAllAdminReviews());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.put('/admin/reviews/:id/status', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(setReviewStatus(req.params.id, req.body.status));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketplaceRouter.get('/admin/audit-logs', (req, res) => {
  const user = getSessionUser(req);
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  try {
    res.json(getAuditLogs());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 8. AI ASSISTANT & SMART SEARCH
// ----------------------------------------------------
marketplaceRouter.post('/ai/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });
    const result = await chatShoppingAssistant(message, history || []);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/ai/nl-search', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: 'Query is required' });
    const parsed = await parseNaturalLanguageSearch(query);
    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.get('/ai/reviews/summary/:productId', async (req, res) => {
  try {
    const summary = await summarizeProductReviews(req.params.productId);
    res.json(summary);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketplaceRouter.post('/ai/generate-description', async (req, res) => {
  try {
    const { title, category, features } = req.body;
    const desc = await generateProductDescription(title, category, features || []);
    res.json({ description: desc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 9. REALTIME SERVER-SENT EVENTS
// ----------------------------------------------------
marketplaceRouter.get('/realtime/events', (req, res) => {
  registerSSEClient(req, res);
});
