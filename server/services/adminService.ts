import { db } from '../db/marketplaceDb.js';
import crypto from 'node:crypto';

export function getAdminOverview() {
  // GMV: sum of all paid/completed orders
  const gmvRow = db.prepare(`
    SELECT SUM(total_amount) as total_gmv, COUNT(id) as total_orders
    FROM orders
    WHERE payment_status = 'PAID'
  `).get() as { total_gmv: number; total_orders: number };

  const customersCount = db.prepare(`SELECT COUNT(id) as count FROM users WHERE role = 'CUSTOMER'`).get() as { count: number };
  const sellersCount = db.prepare(`SELECT COUNT(id) as count FROM sellers`).get() as { count: number };
  const productsCount = db.prepare(`SELECT COUNT(id) as count FROM products`).get() as { count: number };
  const pendingRefunds = db.prepare(`SELECT COUNT(id) as count FROM orders WHERE order_status = 'REFUND_REQUESTED'`).get() as { count: number };

  // Low stock products count
  const lowStock = db.prepare(`
    SELECT COUNT(DISTINCT product_id) as count
    FROM product_variants
    WHERE stock_quantity <= 5
  `).get() as { count: number };

  // Recent 8 orders
  const recentOrders = db.prepare(`
    SELECT o.id, o.order_number, o.total_amount, o.order_status, o.payment_status, o.created_at, u.name as customer_name
    FROM orders o
    JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC
    LIMIT 8
  `).all() as any[];

  // Sales trend by status
  const ordersByStatus = db.prepare(`
    SELECT order_status, COUNT(id) as count
    FROM orders
    GROUP BY order_status
  `).all() as any[];

  return {
    metrics: {
      gmv: Number((gmvRow.total_gmv || 0).toFixed(2)),
      totalOrders: gmvRow.total_orders || 0,
      totalCustomers: customersCount.count,
      totalSellers: sellersCount.count,
      totalProducts: productsCount.count,
      pendingRefunds: pendingRefunds.count,
      lowStockAlerts: lowStock.count
    },
    recentOrders,
    ordersByStatus
  };
}

export function getAllAdminOrders() {
  const orders = db.prepare(`
    SELECT o.*, u.name as customer_name, u.email as customer_email,
           (SELECT COUNT(id) FROM order_items WHERE order_id = o.id) as item_count
    FROM orders o
    JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC
    LIMIT 50
  `).all() as any[];

  return orders;
}

export function getAllAdminProducts() {
  return db.prepare(`
    SELECT 
      p.*,
      c.name as category_name,
      b.name as brand_name,
      s.store_name,
      (SELECT SUM(stock_quantity) FROM product_variants pv WHERE pv.product_id = p.id) as total_stock
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN sellers s ON s.id = p.seller_id
    ORDER BY p.created_at DESC
  `).all() as any[];
}

export function setProductStatus(productId: string, status: 'APPROVED' | 'PENDING' | 'REJECTED') {
  db.prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?').run(status, new Date().toISOString(), productId);
  return { success: true, productId, status };
}

export function toggleProductFeatured(productId: string) {
  const p = db.prepare('SELECT is_featured FROM products WHERE id = ?').get(productId) as any;
  if (!p) throw new Error('Product not found');
  const newFeatured = p.is_featured ? 0 : 1;
  db.prepare('UPDATE products SET is_featured = ?, updated_at = ? WHERE id = ?').run(newFeatured, new Date().toISOString(), productId);
  return { success: true, productId, isFeatured: Boolean(newFeatured) };
}

export function getAllAdminSellers() {
  return db.prepare(`
    SELECT s.*, u.name as owner_name, u.email as owner_email,
           (SELECT COUNT(id) FROM products WHERE seller_id = s.id) as product_count
    FROM sellers s
    JOIN users u ON u.id = s.user_id
    ORDER BY s.created_at DESC
  `).all() as any[];
}

export function setSellerStatus(sellerId: string, status: 'APPROVED' | 'PENDING' | 'REJECTED' | 'SUSPENDED') {
  db.prepare('UPDATE sellers SET status = ? WHERE id = ?').run(status, sellerId);
  return { success: true, sellerId, status };
}

export function setSellerCommission(sellerId: string, rate: number) {
  db.prepare('UPDATE sellers SET commission_rate = ? WHERE id = ?').run(rate, sellerId);
  return { success: true, sellerId, commissionRate: rate };
}

export function getAllAdminCustomers() {
  return db.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.phone, u.created_at,
           (SELECT COUNT(id) FROM orders WHERE user_id = u.id) as order_count,
           (SELECT SUM(total_amount) FROM orders WHERE user_id = u.id AND payment_status = 'PAID') as total_spent
    FROM users u
    ORDER BY u.created_at DESC
  `).all() as any[];
}

export function getAllAdminCoupons() {
  return db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all() as any[];
}

export function createAdminCoupon(data: {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  expiryDate?: string;
  usageLimit?: number;
}) {
  const id = `cpn_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, expiry_date, usage_limit, times_used, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)
  `).run(
    id,
    data.code.toUpperCase().trim(),
    data.discountType,
    data.discountValue,
    data.minOrderAmount || 0,
    data.maxDiscount || null,
    data.expiryDate || '2030-12-31T23:59:59Z',
    data.usageLimit || 1000,
    now
  );

  return { success: true, id, code: data.code.toUpperCase().trim() };
}

export function deleteAdminCoupon(couponId: string) {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(couponId);
  return { success: true, couponId };
}

export function getAllAdminReviews() {
  return db.prepare(`
    SELECT r.*, p.title as product_title, p.slug as product_slug, u.name as user_name
    FROM reviews r
    JOIN products p ON p.id = r.product_id
    JOIN users u ON u.id = r.user_id
    ORDER BY r.created_at DESC
    LIMIT 100
  `).all() as any[];
}

export function setReviewStatus(reviewId: string, status: 'APPROVED' | 'PENDING' | 'REJECTED') {
  db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(status, reviewId);
  return { success: true, reviewId, status };
}

export function getAuditLogs() {
  return db.prepare(`
    SELECT a.*, u.name as user_name, u.email as user_email
    FROM audit_logs a
    LEFT JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC
    LIMIT 100
  `).all() as any[];
}
