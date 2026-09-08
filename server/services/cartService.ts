import { db } from '../db/marketplaceDb.js';
import crypto from 'node:crypto';

export function getOrCreateCart(userId?: string, sessionId?: string) {
  let cart: any = null;

  if (userId) {
    // 1. First, check if user already has an active cart
    cart = db.prepare('SELECT * FROM carts WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1').get(userId);

    // 2. If a guest cart exists for this session, handle claiming or merging items
    if (sessionId) {
      const guestCart = db
        .prepare('SELECT * FROM carts WHERE session_id = ? AND (user_id IS NULL OR user_id = ?) LIMIT 1')
        .get(sessionId, userId) as any;

      if (guestCart && (!cart || guestCart.id !== cart.id)) {
        if (!cart) {
          // Claim guest cart for this user and detach guest session_id
          db.prepare('UPDATE carts SET user_id = ?, session_id = NULL, updated_at = ? WHERE id = ?')
            .run(userId, new Date().toISOString(), guestCart.id);
          cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(guestCart.id);
        } else {
          // Merge items from guestCart into userCart
          const guestItems = db.prepare('SELECT * FROM cart_items WHERE cart_id = ?').all(guestCart.id) as any[];
          for (const item of guestItems) {
            const existingItem = db.prepare(`
              SELECT id, quantity FROM cart_items 
              WHERE cart_id = ? AND product_id = ? AND (variant_id = ? OR (variant_id IS NULL AND ? IS NULL))
            `).get(cart.id, item.product_id, item.variant_id, item.variant_id) as any;

            if (existingItem) {
              db.prepare('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?')
                .run(item.quantity, existingItem.id);
            } else {
              db.prepare('UPDATE cart_items SET cart_id = ? WHERE id = ?').run(cart.id, item.id);
            }
          }
          // Remove guest cart now that items are merged
          db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);
        }
      }
    }

    // 3. If no cart exists for the user, create a brand new user cart
    if (!cart) {
      const cartId = `cart_${crypto.randomBytes(8).toString('hex')}`;
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO carts (id, user_id, session_id, coupon_code, discount_amount, updated_at)
        VALUES (?, ?, NULL, NULL, 0, ?)
      `).run(cartId, userId, now);

      cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cartId);
    }

    return cart;
  }

  // ---------------------------------------------
  // GUEST / ANONYMOUS SESSION
  // ---------------------------------------------
  if (sessionId) {
    cart = db.prepare('SELECT * FROM carts WHERE session_id = ? ORDER BY updated_at DESC LIMIT 1').get(sessionId);
  }

  if (!cart) {
    const cartId = `cart_${crypto.randomBytes(8).toString('hex')}`;
    const sId = sessionId || `guest_${crypto.randomBytes(8).toString('hex')}`;
    const now = new Date().toISOString();

    try {
      db.prepare(`
        INSERT INTO carts (id, user_id, session_id, coupon_code, discount_amount, updated_at)
        VALUES (?, NULL, ?, NULL, 0, ?)
      `).run(cartId, sId, now);
      cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cartId);
    } catch {
      // If concurrent request or session conflict, re-fetch or generate new ID
      if (sessionId) {
        cart = db.prepare('SELECT * FROM carts WHERE session_id = ?').get(sessionId);
      }
      if (!cart) {
        const fallbackSession = `guest_${crypto.randomBytes(10).toString('hex')}`;
        const newCartId = `cart_${crypto.randomBytes(8).toString('hex')}`;
        db.prepare(`
          INSERT INTO carts (id, user_id, session_id, coupon_code, discount_amount, updated_at)
          VALUES (?, NULL, ?, NULL, 0, ?)
        `).run(newCartId, fallbackSession, now);
        cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(newCartId);
      }
    }
  }

  return cart;
}

export function getCartDetails(userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);

  const items = db.prepare(`
    SELECT 
      ci.id, ci.cart_id, ci.product_id, ci.variant_id, ci.quantity, ci.price_at_addition,
      p.title as product_title, p.slug as product_slug, p.sale_price as current_price,
      p.base_price, p.images,
      pv.name as variant_name, pv.sku, pv.stock_quantity, pv.price as variant_price,
      s.store_name as seller_name
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    LEFT JOIN product_variants pv ON pv.id = ci.variant_id
    LEFT JOIN sellers s ON s.id = p.seller_id
    WHERE ci.cart_id = ?
    ORDER BY ci.created_at ASC
  `).all(cart.id) as any[];

  let subtotal = 0;
  const formattedItems = items.map((item) => {
    let images: string[] = [];
    try { images = JSON.parse(item.images); } catch { images = []; }
    const unitPrice = item.variant_price || item.current_price;
    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    return {
      id: item.id,
      productId: item.product_id,
      productTitle: item.product_title,
      productSlug: item.product_slug,
      variantId: item.variant_id,
      variantName: item.variant_name,
      sku: item.sku,
      unitPrice,
      quantity: item.quantity,
      itemTotal,
      image: images[0] || '',
      inStock: item.stock_quantity >= item.quantity,
      availableStock: item.stock_quantity,
      sellerName: item.seller_name
    };
  });

  // Calculate discount from coupon
  let discountAmount = 0;
  let couponDetails = null;

  if (cart.coupon_code) {
    const coupon = db.prepare(`
      SELECT * FROM coupons 
      WHERE code = ? AND is_active = 1
    `).get(cart.coupon_code) as any;

    if (coupon && subtotal >= coupon.min_order_amount) {
      if (coupon.discount_type === 'PERCENTAGE') {
        discountAmount = (subtotal * coupon.discount_value) / 100;
        if (coupon.max_discount && discountAmount > coupon.max_discount) {
          discountAmount = coupon.max_discount;
        }
      } else {
        discountAmount = Math.min(subtotal, coupon.discount_value);
      }
      couponDetails = {
        code: coupon.code,
        discountType: coupon.discount_type,
        discountValue: coupon.discount_value,
        discountAmount: Number(discountAmount.toFixed(2))
      };
    }
  }

  // Shipping logic: free over $100, else $9.99
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const shippingFee = taxableAmount > 100 || subtotal === 0 ? 0 : 9.99;
  const taxAmount = Number((taxableAmount * 0.0825).toFixed(2)); // Standard 8.25% tax
  const total = Number((taxableAmount + shippingFee + taxAmount).toFixed(2));

  return {
    cartId: cart.id,
    items: formattedItems,
    itemCount: formattedItems.reduce((acc, i) => acc + i.quantity, 0),
    subtotal: Number(subtotal.toFixed(2)),
    coupon: couponDetails,
    discountAmount: Number(discountAmount.toFixed(2)),
    shippingFee: Number(shippingFee.toFixed(2)),
    taxAmount,
    total
  };
}

export function addToCart(data: {
  userId?: string;
  sessionId?: string;
  productId: string;
  variantId?: string;
  quantity: number;
}) {
  const cart = getOrCreateCart(data.userId, data.sessionId);
  const qty = Math.max(1, data.quantity || 1);

  // Validate product and stock
  const product = db.prepare('SELECT id, sale_price FROM products WHERE id = ? AND status = ?').get(data.productId, 'APPROVED') as any;
  if (!product) throw new Error('Product not found or currently unavailable.');

  let unitPrice = product.sale_price;
  let variantId = data.variantId;

  if (variantId) {
    const variant = db.prepare('SELECT id, price, stock_quantity FROM product_variants WHERE id = ? AND product_id = ?').get(variantId, data.productId) as any;
    if (!variant) throw new Error('Selected variant not found.');
    if (variant.stock_quantity < qty) throw new Error(`Only ${variant.stock_quantity} units available in stock.`);
    unitPrice = variant.price || unitPrice;
  } else {
    // Default to first variant if exists
    const defaultVariant = db.prepare('SELECT id, price, stock_quantity FROM product_variants WHERE product_id = ? LIMIT 1').get(data.productId) as any;
    if (defaultVariant) {
      variantId = defaultVariant.id;
      unitPrice = defaultVariant.price || unitPrice;
    }
  }

  // Check if item already in cart
  const existingItem = db.prepare(`
    SELECT id, quantity FROM cart_items 
    WHERE cart_id = ? AND product_id = ? AND (variant_id = ? OR (variant_id IS NULL AND ? IS NULL))
  `).get(cart.id, data.productId, variantId || null, variantId || null) as any;

  const now = new Date().toISOString();

  if (existingItem) {
    const newQty = existingItem.quantity + qty;
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(newQty, existingItem.id);
  } else {
    const itemId = `ci_${crypto.randomBytes(8).toString('hex')}`;
    db.prepare(`
      INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, price_at_addition, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(itemId, cart.id, data.productId, variantId || null, qty, unitPrice, now);
  }

  db.prepare('UPDATE carts SET updated_at = ? WHERE id = ?').run(now, cart.id);
  return getCartDetails(data.userId, data.sessionId);
}

export function updateCartItemQuantity(itemId: string, quantity: number, userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cart.id);
  } else {
    // Check variant stock
    const item = db.prepare(`
      SELECT ci.id, ci.quantity, pv.stock_quantity
      FROM cart_items ci
      LEFT JOIN product_variants pv ON pv.id = ci.variant_id
      WHERE ci.id = ? AND ci.cart_id = ?
    `).get(itemId, cart.id) as any;

    if (!item) throw new Error('Cart item not found.');

    if (item.stock_quantity && quantity > item.stock_quantity) {
      throw new Error(`Maximum available stock reached (${item.stock_quantity}).`);
    }

    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, itemId);
  }

  db.prepare('UPDATE carts SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), cart.id);
  return getCartDetails(userId, sessionId);
}

export function removeCartItem(itemId: string, userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);
  db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cart.id);
  db.prepare('UPDATE carts SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), cart.id);
  return getCartDetails(userId, sessionId);
}

export function clearCart(userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);
  db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
  db.prepare('UPDATE carts SET coupon_code = NULL, discount_amount = 0, updated_at = ? WHERE id = ?').run(new Date().toISOString(), cart.id);
  return getCartDetails(userId, sessionId);
}

export function applyCouponToCart(code: string, userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);
  const coupon = db.prepare(`
    SELECT * FROM coupons 
    WHERE code = ? AND is_active = 1
  `).get(code.toUpperCase().trim()) as any;

  if (!coupon) {
    throw new Error('Invalid or expired coupon code.');
  }

  if (coupon.expiry_date && new Date(coupon.expiry_date).getTime() < Date.now()) {
    throw new Error('This coupon code has expired.');
  }

  db.prepare('UPDATE carts SET coupon_code = ?, updated_at = ? WHERE id = ?').run(coupon.code, new Date().toISOString(), cart.id);
  return getCartDetails(userId, sessionId);
}

export function removeCouponFromCart(userId?: string, sessionId?: string) {
  const cart = getOrCreateCart(userId, sessionId);
  db.prepare('UPDATE carts SET coupon_code = NULL, discount_amount = 0, updated_at = ? WHERE id = ?').run(new Date().toISOString(), cart.id);
  return getCartDetails(userId, sessionId);
}
