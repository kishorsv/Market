import { db } from '../db/marketplaceDb.js';
import crypto from 'node:crypto';
import { addToCart } from './cartService.js';

export function getWishlist(userId: string) {
  const items = db.prepare(`
    SELECT 
      w.id as wishlist_id, w.created_at as saved_at,
      p.id, p.title, p.slug, p.base_price, p.sale_price, p.discount_percent,
      p.images, p.rating, p.review_count,
      (SELECT SUM(stock_quantity) FROM product_variants pv WHERE pv.product_id = p.id) as total_stock,
      s.store_name
    FROM wishlists w
    JOIN products p ON p.id = w.product_id
    LEFT JOIN sellers s ON s.id = p.seller_id
    WHERE w.user_id = ?
    ORDER BY w.created_at DESC
  `).all(userId) as any[];

  return items.map((p) => {
    let images: string[] = [];
    try { images = JSON.parse(p.images); } catch { images = []; }
    return {
      wishlistId: p.wishlist_id,
      id: p.id,
      title: p.title,
      slug: p.slug,
      basePrice: p.base_price,
      salePrice: p.sale_price,
      discountPercent: p.discount_percent,
      image: images[0] || '',
      rating: p.rating,
      reviewCount: p.review_count,
      inStock: (p.total_stock || 0) > 0,
      sellerName: p.store_name,
      savedAt: p.saved_at
    };
  });
}

export function toggleWishlist(userId: string, productId: string) {
  const existing = db.prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?').get(userId, productId) as any;

  if (existing) {
    db.prepare('DELETE FROM wishlists WHERE id = ?').run(existing.id);
    return { inWishlist: false, productId };
  } else {
    const id = `wsh_${crypto.randomBytes(8).toString('hex')}`;
    db.prepare('INSERT INTO wishlists (id, user_id, product_id, created_at) VALUES (?, ?, ?, ?)').run(
      id,
      userId,
      productId,
      new Date().toISOString()
    );
    return { inWishlist: true, productId };
  }
}

export function moveWishlistItemToCart(userId: string, productId: string) {
  // Add to cart
  addToCart({
    userId,
    productId,
    quantity: 1
  });

  // Remove from wishlist
  db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(userId, productId);
  return getWishlist(userId);
}
