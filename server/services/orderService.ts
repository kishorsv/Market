import { db } from '../db/marketplaceDb.js';
import crypto from 'node:crypto';
import { getCartDetails, clearCart } from './cartService.js';
import { broadcastEvent } from './realtimeService.js';

export interface ShippingAddress {
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export function createOrderFromCart(data: {
  userId: string;
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  deliveryMethod?: 'STANDARD' | 'EXPRESS' | 'NEXT_DAY';
  paymentMethod?: string;
}) {
  const cart = getCartDetails(data.userId);
  if (!cart.items || cart.items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  // Delivery method adjustment
  let shippingFee = cart.shippingFee;
  const delivery = data.deliveryMethod || 'STANDARD';
  if (delivery === 'EXPRESS') shippingFee = 15.00;
  if (delivery === 'NEXT_DAY') shippingFee = 25.00;

  const totalAmount = Number((cart.subtotal - cart.discountAmount + shippingFee + cart.taxAmount).toFixed(2));
  const orderId = `ord_${crypto.randomBytes(8).toString('hex')}`;
  const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  // SQLite Transaction for inventory deduction & order creation
  db.exec('BEGIN TRANSACTION');

  try {
    // 1. Validate and deduct stock for all items
    for (const item of cart.items) {
      if (item.variantId) {
        const variant = db.prepare('SELECT stock_quantity, reserved_quantity FROM product_variants WHERE id = ?').get(item.variantId) as any;
        if (!variant || variant.stock_quantity < item.quantity) {
          throw new Error(`Item "${item.productTitle}" (${item.variantName}) only has ${variant ? variant.stock_quantity : 0} items in stock.`);
        }

        const newStock = variant.stock_quantity - item.quantity;
        db.prepare('UPDATE product_variants SET stock_quantity = ? WHERE id = ?').run(newStock, item.variantId);

        // Record inventory log
        db.prepare(`
          INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, reason, previous_stock, new_stock, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          `log_${crypto.randomBytes(8).toString('hex')}`,
          item.productId,
          item.variantId,
          -item.quantity,
          `Order #${orderNumber} fulfillment`,
          variant.stock_quantity,
          newStock,
          now
        );
      }

      // Increment total sales on product
      db.prepare('UPDATE products SET total_sales = total_sales + ? WHERE id = ?').run(item.quantity, item.productId);
    }

    // 2. Insert Order
    const trackingNumber = `TRK${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const carrier = delivery === 'NEXT_DAY' ? 'FedEx Priority Overnight' : (delivery === 'EXPRESS' ? 'UPS 2nd Day Air' : 'USPS Ground Advantage');
    const estDeliveryDate = new Date(Date.now() + (delivery === 'NEXT_DAY' ? 1 : (delivery === 'EXPRESS' ? 2 : 5)) * 24 * 3600 * 1000);

    db.prepare(`
      INSERT INTO orders (
        id, order_number, user_id, shipping_address, billing_address, delivery_method,
        subtotal, discount_amount, shipping_fee, tax_amount, total_amount,
        payment_status, payment_method, payment_intent_id, order_status,
        tracking_number, carrier, estimated_delivery, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      orderNumber,
      data.userId,
      JSON.stringify(data.shippingAddress),
      JSON.stringify(data.billingAddress || data.shippingAddress),
      delivery,
      cart.subtotal,
      cart.discountAmount,
      shippingFee,
      cart.taxAmount,
      totalAmount,
      'PAID',
      data.paymentMethod || 'CARD',
      `pi_sim_${crypto.randomBytes(8).toString('hex')}`,
      'PAID',
      trackingNumber,
      carrier,
      estDeliveryDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      now,
      now
    );

    // 3. Insert Order Items & update Seller earnings
    for (const item of cart.items) {
      // Find seller
      const product = db.prepare('SELECT seller_id FROM products WHERE id = ?').get(item.productId) as any;
      const sellerId = product ? product.seller_id : 'sel_store_001';

      db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, variant_id, seller_id, title, variant_name, price, quantity, total_price, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `oi_${crypto.randomBytes(8).toString('hex')}`,
        orderId,
        item.productId,
        item.variantId || null,
        sellerId,
        item.productTitle,
        item.variantName || null,
        item.unitPrice,
        item.quantity,
        item.itemTotal,
        'PAID'
      );

      // Add revenue to seller (after commission 10%)
      const netSellerRevenue = Number((item.itemTotal * 0.90).toFixed(2));
      db.prepare(`
        UPDATE sellers 
        SET total_revenue = total_revenue + ?, pending_payout = pending_payout + ?
        WHERE id = ?
      `).run(item.itemTotal, netSellerRevenue, sellerId);
    }

    // 4. Order status history
    db.prepare(`
      INSERT INTO order_status_history (id, order_id, status, note, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      `osh_${crypto.randomBytes(8).toString('hex')}`,
      orderId,
      'PAID',
      'Order placed and payment successfully captured.',
      now
    );

    // 5. If coupon used, increment coupon times_used
    if (cart.coupon?.code) {
      db.prepare('UPDATE coupons SET times_used = times_used + 1 WHERE code = ?').run(cart.coupon.code);
    }

    // 6. Clear user cart
    clearCart(data.userId);

    // 7. Insert customer notification
    db.prepare(`
      INSERT INTO notifications (id, user_id, type, title, message, link, read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      `notif_${crypto.randomBytes(8).toString('hex')}`,
      data.userId,
      'ORDER_PLACED',
      `Order ${orderNumber} Confirmed!`,
      `Thank you for your order totaling $${totalAmount.toFixed(2)}. Tracking will update once shipped.`,
      `/orders/${orderId}`,
      now
    );

    // Commit transaction
    db.exec('COMMIT');

    // Broadcast SSE realtime event
    broadcastEvent('order_placed', { orderId, orderNumber, totalAmount });

    return getOrderDetails(orderId, data.userId);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function getUserOrders(userId: string) {
  const orders = db.prepare(`
    SELECT * FROM orders
    WHERE user_id = ?
    ORDER BY created_at DESC
  `).all(userId) as any[];

  return orders.map((o) => {
    const items = db.prepare(`
      SELECT oi.*, p.slug as product_slug, p.images
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ?
    `).all(o.id) as any[];

    let shippingAddr: any = {};
    try { shippingAddr = JSON.parse(o.shipping_address); } catch { shippingAddr = {}; }

    return {
      id: o.id,
      orderNumber: o.order_number,
      deliveryMethod: o.delivery_method,
      subtotal: o.subtotal,
      discountAmount: o.discount_amount,
      shippingFee: o.shipping_fee,
      taxAmount: o.tax_amount,
      totalAmount: o.total_amount,
      paymentStatus: o.payment_status,
      paymentMethod: o.payment_method,
      orderStatus: o.order_status,
      trackingNumber: o.tracking_number,
      carrier: o.carrier,
      estimatedDelivery: o.estimated_delivery,
      shippingAddress: shippingAddr,
      createdAt: o.created_at,
      itemCount: items.reduce((acc, i) => acc + i.quantity, 0),
      items: items.map((i) => {
        let images: string[] = [];
        try { images = JSON.parse(i.images); } catch { images = []; }
        return {
          id: i.id,
          productId: i.product_id,
          productSlug: i.product_slug,
          title: i.title,
          variantName: i.variant_name,
          price: i.price,
          quantity: i.quantity,
          totalPrice: i.total_price,
          image: images[0] || ''
        };
      })
    };
  });
}

export function getOrderDetails(orderId: string, userId?: string) {
  let orderQuery = 'SELECT * FROM orders WHERE id = ? OR order_number = ?';
  const params: any[] = [orderId, orderId];

  if (userId) {
    // If not admin, check user_id
    const user = db.prepare('SELECT role FROM users WHERE id = ?').get(userId) as any;
    if (user && user.role !== 'ADMIN') {
      orderQuery += ' AND user_id = ?';
      params.push(userId);
    }
  }

  const order = db.prepare(orderQuery).get(...params) as any;
  if (!order) return null;

  const items = db.prepare(`
    SELECT oi.*, p.slug as product_slug, p.images, s.store_name
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    LEFT JOIN sellers s ON s.id = oi.seller_id
    WHERE oi.order_id = ?
  `).all(order.id) as any[];

  const history = db.prepare(`
    SELECT * FROM order_status_history
    WHERE order_id = ?
    ORDER BY created_at ASC
  `).all(order.id) as any[];

  let shippingAddr: any = {};
  try { shippingAddr = JSON.parse(order.shipping_address); } catch { shippingAddr = {}; }

  let billingAddr: any = {};
  try { billingAddr = JSON.parse(order.billing_address); } catch { billingAddr = {}; }

  return {
    id: order.id,
    orderNumber: order.order_number,
    userId: order.user_id,
    deliveryMethod: order.delivery_method,
    subtotal: order.subtotal,
    discountAmount: order.discount_amount,
    shippingFee: order.shipping_fee,
    taxAmount: order.tax_amount,
    totalAmount: order.total_amount,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method,
    orderStatus: order.order_status,
    trackingNumber: order.tracking_number,
    carrier: order.carrier,
    estimatedDelivery: order.estimated_delivery,
    shippingAddress: shippingAddr,
    billingAddress: billingAddr,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items: items.map((i) => {
      let images: string[] = [];
      try { images = JSON.parse(i.images); } catch { images = []; }
      return {
        id: i.id,
        productId: i.product_id,
        productSlug: i.product_slug,
        title: i.title,
        variantName: i.variant_name,
        price: i.price,
        quantity: i.quantity,
        totalPrice: i.total_price,
        status: i.status,
        sellerName: i.store_name,
        image: images[0] || ''
      };
    }),
    history: history.map((h) => ({
      status: h.status,
      note: h.note,
      timestamp: h.created_at
    }))
  };
}

export function updateOrderStatus(orderId: string, newStatus: string, note?: string) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
  if (!order) throw new Error('Order not found');

  const now = new Date().toISOString();
  db.prepare('UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?').run(newStatus, now, orderId);

  db.prepare(`
    INSERT INTO order_status_history (id, order_id, status, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(`osh_${crypto.randomBytes(8).toString('hex')}`, orderId, newStatus, note || `Status updated to ${newStatus}`, now);

  // Notify customer
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, link, read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    `notif_${crypto.randomBytes(8).toString('hex')}`,
    order.user_id,
    'ORDER_UPDATE',
    `Order ${order.order_number} Update: ${newStatus}`,
    note || `Your order status has changed to ${newStatus}.`,
    `/orders/${orderId}`,
    now
  );

  broadcastEvent('order_status_change', { orderId, newStatus });
  return getOrderDetails(orderId);
}

export function cancelOrder(orderId: string, userId: string, reason?: string) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, userId) as any;
  if (!order) throw new Error('Order not found.');

  if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].includes(order.order_status)) {
    throw new Error(`Cannot cancel order in ${order.order_status} status.`);
  }

  return updateOrderStatus(orderId, 'CANCELLED', reason || 'Customer requested order cancellation before shipment.');
}

export function requestOrderReturn(orderId: string, userId: string, reason: string) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, userId) as any;
  if (!order) throw new Error('Order not found.');

  return updateOrderStatus(orderId, 'REFUND_REQUESTED', `Return/Refund requested: ${reason}`);
}
