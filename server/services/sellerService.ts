import { db } from '../db/marketplaceDb.js';
import crypto from 'node:crypto';
import { broadcastEvent } from './realtimeService.js';

export function getSellerDashboard(userId: string) {
  const seller = db.prepare('SELECT * FROM sellers WHERE user_id = ?').get(userId) as any;
  if (!seller) throw new Error('Seller profile not found for this account.');

  // Total products
  const productCount = db.prepare('SELECT COUNT(*) as count FROM products WHERE seller_id = ?').get(seller.id) as { count: number };

  // Orders count involving this seller
  const orderCount = db.prepare(`
    SELECT COUNT(DISTINCT order_id) as count 
    FROM order_items 
    WHERE seller_id = ?
  `).get(seller.id) as { count: number };

  // Low stock variants count
  const lowStockCount = db.prepare(`
    SELECT COUNT(pv.id) as count
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    WHERE p.seller_id = ? AND pv.stock_quantity < 10
  `).get(seller.id) as { count: number };

  // Recent orders
  const recentOrders = db.prepare(`
    SELECT oi.id, oi.order_id, oi.title, oi.variant_name, oi.price, oi.quantity, oi.total_price, oi.status,
           o.order_number, o.created_at, u.name as customer_name
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN users u ON u.id = o.user_id
    WHERE oi.seller_id = ?
    ORDER BY o.created_at DESC
    LIMIT 10
  `).all(seller.id) as any[];

  return {
    seller: {
      id: seller.id,
      storeName: seller.store_name,
      storeSlug: seller.store_slug,
      description: seller.description,
      logo: seller.logo,
      banner: seller.banner,
      commissionRate: seller.commission_rate,
      status: seller.status,
      bankAccount: seller.bank_account,
      rating: seller.rating,
      totalRevenue: seller.total_revenue,
      pendingPayout: seller.pending_payout,
      createdAt: seller.created_at
    },
    metrics: {
      totalProducts: productCount.count,
      totalOrders: orderCount.count,
      lowStockAlerts: lowStockCount.count,
      revenue: seller.total_revenue,
      pendingPayout: seller.pending_payout
    },
    recentOrders
  };
}

export function getSellerProducts(userId: string) {
  const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(userId) as any;
  if (!seller) throw new Error('Seller profile not found.');

  const products = db.prepare(`
    SELECT 
      p.*,
      c.name as category_name,
      b.name as brand_name,
      (SELECT SUM(stock_quantity) FROM product_variants pv WHERE pv.product_id = p.id) as total_stock
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.seller_id = ?
    ORDER BY p.created_at DESC
  `).all(seller.id) as any[];

  return products.map((p) => {
    let images: string[] = [];
    try { images = JSON.parse(p.images); } catch { images = []; }

    const variants = db.prepare('SELECT * FROM product_variants WHERE product_id = ?').all(p.id) as any[];

    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      basePrice: p.base_price,
      salePrice: p.sale_price,
      discountPercent: p.discount_percent,
      images,
      videoUrl: p.video_url,
      status: p.status,
      rating: p.rating,
      reviewCount: p.review_count,
      totalSales: p.total_sales,
      totalStock: p.total_stock !== null ? Number(p.total_stock) : 0,
      categoryName: p.category_name,
      brandName: p.brand_name,
      variantsCount: variants.length,
      createdAt: p.created_at
    };
  });
}

export function createSellerProduct(userId: string, data: {
  title: string;
  categoryId: string;
  brandId?: string;
  description: string;
  basePrice: number;
  salePrice: number;
  discountPercent?: number;
  images: string[];
  videoUrl?: string;
  tags?: string[];
  specifications?: Record<string, string>;
  variants?: Array<{ name: string; sku: string; price: number; stock: number; attributes?: any }>;
}) {
  const seller = db.prepare('SELECT id FROM sellers WHERE user_id = ?').get(userId) as any;
  if (!seller) throw new Error('Seller profile not found.');

  const productId = `prod_${crypto.randomBytes(8).toString('hex')}`;
  const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + crypto.randomBytes(3).toString('hex');
  const now = new Date().toISOString();

  const disc = data.discountPercent || (data.basePrice > data.salePrice ? Math.round(((data.basePrice - data.salePrice) / data.basePrice) * 100) : 0);

  db.prepare(`
    INSERT INTO products (
      id, seller_id, category_id, brand_id, title, slug, description, specifications,
      base_price, sale_price, discount_percent, images, video_url, tags, is_featured,
      status, rating, review_count, total_sales, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'APPROVED', 5.0, 0, 0, ?, ?)
  `).run(
    productId,
    seller.id,
    data.categoryId,
    data.brandId || null,
    data.title.trim(),
    slug,
    data.description.trim(),
    JSON.stringify(data.specifications || {}),
    data.basePrice,
    data.salePrice,
    disc,
    JSON.stringify(data.images && data.images.length > 0 ? data.images : ['https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80']),
    data.videoUrl || null,
    JSON.stringify(data.tags || []),
    now,
    now
  );

  // Insert variants
  const variants = data.variants && data.variants.length > 0 ? data.variants : [
    { name: 'Standard Edition', sku: `SKU-${crypto.randomBytes(4).toString('hex').toUpperCase()}`, price: data.salePrice, stock: 25, attributes: {} }
  ];

  for (const v of variants) {
    const vId = `var_${crypto.randomBytes(8).toString('hex')}`;
    db.prepare(`
      INSERT INTO product_variants (id, product_id, name, sku, attributes, price, stock_quantity, reserved_quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      vId,
      productId,
      v.name,
      v.sku,
      JSON.stringify(v.attributes || {}),
      v.price || data.salePrice,
      v.stock || 10
    );

    // Initial inventory log
    db.prepare(`
      INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, reason, previous_stock, new_stock, created_at)
      VALUES (?, ?, ?, ?, 'New Product Variant Creation', 0, ?, ?)
    `).run(`log_${crypto.randomBytes(8).toString('hex')}`, productId, vId, v.stock || 10, v.stock || 10, now);
  }

  broadcastEvent('inventory_updated', { productId });
  return { id: productId, slug };
}

export function adjustInventoryStock(userId: string, variantId: string, newStock: number, reason?: string) {
  const variant = db.prepare(`
    SELECT pv.*, p.seller_id, p.id as product_id
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    JOIN sellers s ON s.id = p.seller_id
    WHERE pv.id = ? AND s.user_id = ?
  `).get(variantId, userId) as any;

  if (!variant) throw new Error('Variant not found or unauthorized.');

  const diff = newStock - variant.stock_quantity;
  const now = new Date().toISOString();

  db.prepare('UPDATE product_variants SET stock_quantity = ? WHERE id = ?').run(newStock, variantId);

  db.prepare(`
    INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, reason, previous_stock, new_stock, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(`log_${crypto.randomBytes(8).toString('hex')}`, variant.product_id, variantId, diff, reason || 'Manual seller inventory adjustment', variant.stock_quantity, newStock, now);

  broadcastEvent('inventory_updated', { variantId, productId: variant.product_id, newStock });
  return { success: true, variantId, newStock };
}

export function requestSellerPayout(userId: string, amount?: number) {
  const seller = db.prepare('SELECT id, pending_payout FROM sellers WHERE user_id = ?').get(userId) as any;
  if (!seller) throw new Error('Seller profile not found.');

  const payoutAmount = amount || seller.pending_payout;
  if (payoutAmount <= 0 || payoutAmount > seller.pending_payout) {
    throw new Error('Invalid payout amount or insufficient pending balance.');
  }

  const now = new Date().toISOString();
  const payoutId = `pay_${crypto.randomBytes(8).toString('hex')}`;
  const ref = `ACH-${Math.floor(10000000 + Math.random() * 90000000)}`;

  db.prepare(`
    INSERT INTO seller_payouts (id, seller_id, amount, status, payout_date, reference, created_at)
    VALUES (?, ?, ?, 'PAID', ?, ?, ?)
  `).run(payoutId, seller.id, payoutAmount, now, ref, now);

  db.prepare('UPDATE sellers SET pending_payout = pending_payout - ? WHERE id = ?').run(payoutAmount, seller.id);

  return { success: true, payoutId, reference: ref, amount: payoutAmount };
}
