import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

function resolveDatabasePath(): string {
  const envUrl = process.env.MARKETPLACE_DATABASE_PATH || process.env.MARKETPLACE_DATABASE_URL;
  if (envUrl) {
    // Strip common URI prefixes like 'file:' or 'sqlite:'
    const cleaned = envUrl.replace(/^(sqlite:|file:\/\/|file:)/, '');
    return path.isAbsolute(cleaned) ? cleaned : path.resolve(process.cwd(), cleaned);
  }
  return path.join(process.cwd(), 'marketplace.db');
}

const DB_PATH = resolveDatabasePath();

export let db: DatabaseSync;

export function checkDatabaseHealth(): boolean {
  try {
    if (!db) return false;
    const res = db.prepare('SELECT 1 as alive').get() as any;
    return Boolean(res && res.alive === 1);
  } catch {
    return false;
  }
}

export function closeDatabase(): void {
  try {
    if (db) {
      try {
        db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {
        // ignore checkpoint error on shutdown
      }
      db.close();
      console.log('[Marketplace DB] Database connection closed cleanly.');
    }
  } catch (err: any) {
    console.warn('[Marketplace DB] Error closing database connection:', err?.message || err);
  }
}

function removeCorruptMarketplaceFiles(dbPath: string): void {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const target = `${dbPath}${suffix}`;
    try {
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // ignore unlink error
    }
  }
}

export function initDatabase(maxRetries = 3, retryDelayMs = 150): DatabaseSync {
  let attempt = 0;
  let lastError: any = null;

  while (attempt < maxRetries) {
    attempt++;
    try {
      // Ensure the parent directory exists
      const dbDir = path.dirname(DB_PATH);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      db = new DatabaseSync(DB_PATH);

      // Enable WAL mode and foreign keys for high performance and integrity
      db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;
      `);

      const check = db.prepare('PRAGMA quick_check').get() as any;
      if (!check || check.quick_check !== 'ok') {
        throw new Error('database disk image is malformed');
      }

      createTables();
      seedInitialData();
      return db;
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      console.warn(`[Marketplace DB] Database connection attempt ${attempt}/${maxRetries} failed:`, msg);

      if (/malformed|corrupt|not a database|disk image/i.test(msg)) {
        try {
          if (db) db.close();
        } catch {
          // ignore
        }
        removeCorruptMarketplaceFiles(DB_PATH);
      }

      if (attempt < maxRetries) {
        const sleepDuration = retryDelayMs * attempt;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, sleepDuration);
      }
    }
  }

  console.error('[Marketplace DB] CRITICAL: Could not connect to database after maximum retries. Running in degraded state.');
  throw lastError;
}

function createTables() {
  db.exec(`
    -- 1. Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK(role IN ('CUSTOMER', 'SELLER', 'ADMIN', 'USER', 'TRADER')),
      avatar TEXT,
      phone TEXT,
      address TEXT,
      email_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 2. Sessions table
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 3. Sellers table
    CREATE TABLE IF NOT EXISTS sellers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      store_name TEXT NOT NULL,
      store_slug TEXT UNIQUE NOT NULL,
      description TEXT,
      logo TEXT,
      banner TEXT,
      commission_rate REAL NOT NULL DEFAULT 10.0,
      status TEXT NOT NULL DEFAULT 'APPROVED' CHECK(status IN ('APPROVED', 'PENDING', 'REJECTED', 'SUSPENDED')),
      bank_account TEXT,
      rating REAL NOT NULL DEFAULT 4.9,
      total_revenue REAL NOT NULL DEFAULT 0.0,
      pending_payout REAL NOT NULL DEFAULT 0.0,
      created_at TEXT NOT NULL
    );

    -- 4. Categories table
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      image TEXT,
      parent_id TEXT
    );

    -- 5. Brands table
    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      logo TEXT
    );

    -- 6. Products table
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES categories(id),
      brand_id TEXT REFERENCES brands(id),
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      specifications TEXT NOT NULL DEFAULT '{}',
      base_price REAL NOT NULL,
      sale_price REAL NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 0,
      images TEXT NOT NULL DEFAULT '[]',
      video_url TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'APPROVED' CHECK(status IN ('APPROVED', 'PENDING', 'REJECTED', 'DRAFT')),
      rating REAL NOT NULL DEFAULT 5.0,
      review_count INTEGER NOT NULL DEFAULT 0,
      total_sales INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 7. Product variants table
    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      attributes TEXT NOT NULL DEFAULT '{}',
      price REAL NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      reserved_quantity INTEGER NOT NULL DEFAULT 0,
      image TEXT
    );

    -- 8. Inventory transaction logs
    CREATE TABLE IF NOT EXISTS inventory_logs (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,
      change_amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      previous_stock INTEGER NOT NULL,
      new_stock INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 9. Carts table
    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      session_id TEXT,
      coupon_code TEXT,
      discount_amount REAL NOT NULL DEFAULT 0.0,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_carts_session_id ON carts(session_id);
    CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);

    -- 10. Cart items table
    CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      price_at_addition REAL NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 11. Wishlists table
    CREATE TABLE IF NOT EXISTS wishlists (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, product_id)
    );

    -- 12. Coupons table
    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('PERCENTAGE', 'FIXED')),
      discount_value REAL NOT NULL,
      min_order_amount REAL NOT NULL DEFAULT 0.0,
      max_discount REAL,
      expiry_date TEXT,
      usage_limit INTEGER DEFAULT 1000,
      times_used INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    -- 13. Orders table
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      shipping_address TEXT NOT NULL,
      billing_address TEXT,
      delivery_method TEXT NOT NULL DEFAULT 'STANDARD',
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0.0,
      shipping_fee REAL NOT NULL DEFAULT 0.0,
      tax_amount REAL NOT NULL DEFAULT 0.0,
      total_amount REAL NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
      payment_method TEXT NOT NULL DEFAULT 'CARD',
      payment_intent_id TEXT,
      order_status TEXT NOT NULL DEFAULT 'PAID' CHECK(order_status IN ('PENDING', 'PAID', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUND_REQUESTED', 'REFUNDED')),
      tracking_number TEXT,
      carrier TEXT,
      estimated_delivery TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 14. Order items table
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      variant_id TEXT REFERENCES product_variants(id),
      seller_id TEXT NOT NULL REFERENCES sellers(id),
      title TEXT NOT NULL,
      variant_name TEXT,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      total_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'PAID'
    );

    -- 15. Order status history
    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL
    );

    -- 16. Reviews table
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      order_id TEXT REFERENCES orders(id),
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT,
      comment TEXT NOT NULL,
      is_verified_purchase INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'APPROVED' CHECK(status IN ('APPROVED', 'PENDING', 'REJECTED')),
      helpful_votes INTEGER NOT NULL DEFAULT 0,
      seller_reply TEXT,
      created_at TEXT NOT NULL
    );

    -- 17. Notifications table
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    -- 18. Audit logs table
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );

    -- 19. Seller payouts table
    CREATE TABLE IF NOT EXISTS seller_payouts (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'PAID' CHECK(status IN ('PENDING', 'PAID', 'FAILED')),
      payout_date TEXT NOT NULL,
      reference TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Indexes for high-speed queries
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
    CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products(sale_price);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  `);

  // Ensure carts table does not have a restrictive UNIQUE constraint on session_id
  try {
    const indexes = db.prepare('PRAGMA index_list(carts)').all() as any[];
    const hasUniqueSession = indexes.some(
      (idx) => idx.unique === 1 && idx.name && idx.name.includes('sqlite_autoindex_carts_2')
    );
    if (hasUniqueSession) {
      db.exec(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE IF NOT EXISTS carts_migrated (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
          session_id TEXT,
          coupon_code TEXT,
          discount_amount REAL NOT NULL DEFAULT 0.0,
          updated_at TEXT NOT NULL
        );
        INSERT OR IGNORE INTO carts_migrated SELECT id, user_id, session_id, coupon_code, discount_amount, updated_at FROM carts;
        DROP TABLE carts;
        ALTER TABLE carts_migrated RENAME TO carts;
        CREATE INDEX IF NOT EXISTS idx_carts_session_id ON carts(session_id);
        CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);
        PRAGMA foreign_keys = ON;
      `);
    }
  } catch (err) {
    // Table may be fresh or already migrated
  }
}

function seedInitialData() {
  const userCheck = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCheck.count > 0) {
    return; // Already seeded
  }

  const now = new Date().toISOString();
  const passwordHash = bcrypt.hashSync('password123', 10);
  const adminHash = bcrypt.hashSync('admin123', 10);
  const sellerHash = bcrypt.hashSync('seller123', 10);

  // 1. Seed Users
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, avatar, phone, address, email_verified, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const adminId = 'usr_admin_001';
  const sellerId = 'usr_seller_001';
  const customerId = 'usr_cust_001';

  insertUser.run(
    adminId,
    'admin@market.com',
    adminHash,
    'Market Chief Administrator',
    'ADMIN',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    '+1 (555) 019-2831',
    '100 Market Way, Suite 500, San Francisco, CA 94105',
    now,
    now
  );

  insertUser.run(
    sellerId,
    'seller@market.com',
    sellerHash,
    'Marcus Vance',
    'SELLER',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    '+1 (555) 392-1084',
    '450 Tech Plaza, Austin, TX 78701',
    now,
    now
  );

  insertUser.run(
    customerId,
    'customer@market.com',
    passwordHash,
    'Alex Rivera',
    'CUSTOMER',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
    '+1 (555) 839-2041',
    '742 Evergreen Terrace, Seattle, WA 98101',
    now,
    now
  );

  // 2. Seed Sellers
  const sellerStoreId = 'sel_store_001';
  db.prepare(`
    INSERT INTO sellers (id, user_id, store_name, store_slug, description, logo, banner, commission_rate, status, bank_account, rating, total_revenue, pending_payout, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    sellerStoreId,
    sellerId,
    'Apex Sound & Tech',
    'apex-sound-tech',
    'Official authorized premier retailer of audio gear, computing accessories, and high-performance lifestyle electronics.',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    8.5,
    'APPROVED',
    'Chase Bank ****9412',
    4.94,
    48290.00,
    3450.00,
    now
  );

  // 3. Seed Categories
  const categories = [
    {
      id: 'cat_electronics',
      name: 'Electronics & Computing',
      slug: 'electronics-computing',
      description: 'Ultra-fast laptops, crystal 4K displays, and premium mechanical peripherals.',
      image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat_audio',
      name: 'Audio & Acoustics',
      slug: 'audio-acoustics',
      description: 'Studio-grade noise-cancelling headphones, earbuds, and spatial soundbars.',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat_wearables',
      name: 'Wearables & Fitness',
      slug: 'wearables-fitness',
      description: 'Precision heart-rate smartwatches, GPS bands, and titanium health trackers.',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat_footwear',
      name: 'Athletic Footwear',
      slug: 'athletic-footwear',
      description: 'Carbon-plated marathon runners, lifestyle sneakers, and trail shoes.',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat_home',
      name: 'Smart Living & Home',
      slug: 'smart-living-home',
      description: 'Intelligent atmospheric lighting, barista espresso machines, and robotics.',
      image: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=600&q=80',
    },
  ];

  const insertCategory = db.prepare(`
    INSERT INTO categories (id, name, slug, description, image)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const cat of categories) {
    insertCategory.run(cat.id, cat.name, cat.slug, cat.description, cat.image);
  }

  // 4. Seed Brands
  const brands = [
    { id: 'br_sony', name: 'Sony', slug: 'sony', logo: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=120&q=80' },
    { id: 'br_apple', name: 'Apple', slug: 'apple', logo: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=120&q=80' },
    { id: 'br_nike', name: 'Nike', slug: 'nike', logo: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=120&q=80' },
    { id: 'br_bose', name: 'Bose', slug: 'bose', logo: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=120&q=80' },
    { id: 'br_dell', name: 'Dell Technologies', slug: 'dell', logo: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=120&q=80' },
    { id: 'br_logitech', name: 'Logitech Master', slug: 'logitech', logo: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=120&q=80' },
  ];

  const insertBrand = db.prepare(`INSERT INTO brands (id, name, slug, logo) VALUES (?, ?, ?, ?)`);
  for (const br of brands) {
    insertBrand.run(br.id, br.name, br.slug, br.logo);
  }

  // 5. Seed Products & Variants
  const products = [
    {
      id: 'prod_sony_wh1000xm5',
      sellerId: sellerStoreId,
      categoryId: 'cat_audio',
      brandId: 'br_sony',
      title: 'Sony WH-1000XM5 Noise Canceling Headphones',
      slug: 'sony-wh-1000xm5-wireless-noise-canceling',
      description: 'Engineered with two processors and 8 microphones for industry-leading active noise cancellation. Features Auto NC Optimizer, 30-hour battery life, and crystal-clear hands-free calling with 4 beamforming microphones.',
      specifications: JSON.stringify({
        'Driver Unit': '30mm, Dome type (CCAW Voice coil)',
        'Battery Life': 'Up to 30 hours (NC ON), 40 hours (NC OFF)',
        'Bluetooth Version': '5.2 with LDAC, AAC, SBC codecs',
        'Frequency Response': '4 Hz - 40,000 Hz',
        'Weight': '250g',
        'Fast Charging': '3 min charge gives 3 hours playback'
      }),
      basePrice: 399.99,
      salePrice: 348.00,
      discountPercent: 13,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      tags: JSON.stringify(['Headphones', 'Noise Canceling', 'Wireless', 'Bluetooth', 'Sony', 'Audiophile']),
      isFeatured: 1,
      rating: 4.88,
      reviewCount: 42,
      totalSales: 184,
      variants: [
        { name: 'Midnight Black', sku: 'SONY-XM5-BLK', attributes: { color: 'Black' }, price: 348.00, stock: 45 },
        { name: 'Silver Platinum', sku: 'SONY-XM5-SLV', attributes: { color: 'Silver' }, price: 348.00, stock: 28 },
        { name: 'Smoky Navy', sku: 'SONY-XM5-NVY', attributes: { color: 'Navy' }, price: 358.00, stock: 14 }
      ]
    },
    {
      id: 'prod_apple_macbook_m3',
      sellerId: sellerStoreId,
      categoryId: 'cat_electronics',
      brandId: 'br_apple',
      title: 'Apple MacBook Air 15-inch M3 Chip (16GB, 512GB)',
      slug: 'apple-macbook-air-15-m3-512gb',
      description: 'Strikingly thin and fast. Built with the next-generation M3 chip, Liquid Retina display supporting 1 billion colors, 18-hour battery, MagSafe 3 charging, and 1080p FaceTime HD camera.',
      specifications: JSON.stringify({
        'Processor': 'Apple M3 chip (8-core CPU, 10-core GPU)',
        'Unified Memory': '16GB unified memory',
        'Storage': '512GB ultra-fast SSD',
        'Display': '15.3-inch Liquid Retina with True Tone (2880 x 1864)',
        'Battery': 'Up to 18 hours Apple TV app movie playback',
        'Weight': '3.3 pounds (1.51 kg)'
      }),
      basePrice: 1499.00,
      salePrice: 1349.00,
      discountPercent: 10,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: null,
      tags: JSON.stringify(['Laptop', 'MacBook', 'Apple', 'M3', 'Ultrabook', 'Retina']),
      isFeatured: 1,
      rating: 4.95,
      reviewCount: 38,
      totalSales: 96,
      variants: [
        { name: 'Space Gray / 512GB', sku: 'MBA-15-M3-SG-512', attributes: { color: 'Space Gray', storage: '512GB' }, price: 1349.00, stock: 22 },
        { name: 'Midnight / 512GB', sku: 'MBA-15-M3-MD-512', attributes: { color: 'Midnight', storage: '512GB' }, price: 1349.00, stock: 18 },
        { name: 'Starlight / 512GB', sku: 'MBA-15-M3-ST-512', attributes: { color: 'Starlight', storage: '512GB' }, price: 1349.00, stock: 9 }
      ]
    },
    {
      id: 'prod_nike_pegasus40',
      sellerId: sellerStoreId,
      categoryId: 'cat_footwear',
      brandId: 'br_nike',
      title: 'Nike Air Zoom Pegasus 40 Road Running Shoes',
      slug: 'nike-air-zoom-pegasus-40-road-runner',
      description: 'A springy ride for any run, the Peg familiar, just-for-you feel returns to help you accomplish your goals. Features dual Zoom Air units and React foam cushioning for balanced energy return.',
      specifications: JSON.stringify({
        'Surface': 'Road, Track, Treadmill',
        'Drop': '10mm',
        'Weight': '288g (Men size 9)',
        'Cushioning': 'Nike React foam with forefoot and heel Zoom Air units',
        'Upper': 'Engineered circular-knit mesh'
      }),
      basePrice: 130.00,
      salePrice: 99.95,
      discountPercent: 23,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: null,
      tags: JSON.stringify(['Shoes', 'Running', 'Sneakers', 'Nike', 'Footwear', 'Athletic']),
      isFeatured: 1,
      rating: 4.79,
      reviewCount: 56,
      totalSales: 240,
      variants: [
        { name: 'Crimson Red / US 9', sku: 'NIKE-PEG40-RED-9', attributes: { color: 'Crimson Red', size: 'US 9' }, price: 99.95, stock: 35 },
        { name: 'Crimson Red / US 10', sku: 'NIKE-PEG40-RED-10', attributes: { color: 'Crimson Red', size: 'US 10' }, price: 99.95, stock: 40 },
        { name: 'Crimson Red / US 11', sku: 'NIKE-PEG40-RED-11', attributes: { color: 'Crimson Red', size: 'US 11' }, price: 99.95, stock: 19 },
        { name: 'Stealth Black / US 10', sku: 'NIKE-PEG40-BLK-10', attributes: { color: 'Black', size: 'US 10' }, price: 104.95, stock: 25 }
      ]
    },
    {
      id: 'prod_bose_qc_ultra',
      sellerId: sellerStoreId,
      categoryId: 'cat_audio',
      brandId: 'br_bose',
      title: 'Bose QuietComfort Ultra Spatial Audio Earbuds',
      slug: 'bose-quietcomfort-ultra-spatial-earbuds',
      description: 'Breakthrough spatialized audio for more immersive listening that makes your music feel more real than ever before. World-class CustomTune noise cancellation and 6 hours of playback per charge.',
      specifications: JSON.stringify({
        'Audio Technology': 'Bose Immersive Audio Spatialization',
        'Noise Cancellation': 'CustomTune acoustic calibration',
        'Microphones': '3 per earbud with wind-reduction mesh',
        'Battery': 'Up to 6 hours (24 total with wireless charging case)',
        'Water Resistance': 'IPX4 sweat & weather resistance'
      }),
      basePrice: 299.00,
      salePrice: 249.00,
      discountPercent: 17,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: null,
      tags: JSON.stringify(['Earbuds', 'Wireless', 'Spatial Audio', 'Bose', 'Noise Canceling']),
      isFeatured: 0,
      rating: 4.82,
      reviewCount: 29,
      totalSales: 112,
      variants: [
        { name: 'Black Velvet', sku: 'BOSE-QCU-BLK', attributes: { color: 'Black' }, price: 249.00, stock: 32 },
        { name: 'White Smoke', sku: 'BOSE-QCU-WHT', attributes: { color: 'White' }, price: 249.00, stock: 16 }
      ]
    },
    {
      id: 'prod_dell_ultrasharp32',
      sellerId: sellerStoreId,
      categoryId: 'cat_electronics',
      brandId: 'br_dell',
      title: 'Dell UltraSharp 32" 4K UHD USB-C Hub Monitor (U3223QE)',
      slug: 'dell-ultrasharp-32-4k-uhd-usbc-monitor',
      description: 'Be your most productive on a 31.5-inch 4K screen with brilliant color contrast using groundbreaking IPS Black technology and a 90W USB-C productivity hub.',
      specifications: JSON.stringify({
        'Screen Size': '31.5-inch 16:9 widescreen',
        'Resolution': '4K UHD 3840 x 2160 at 60 Hz',
        'Panel Type': 'IPS Black Technology with 2000:1 contrast ratio',
        'Color Gamut': '100% sRGB, 100% Rec 709, 98% DCI-P3',
        'Ports': 'USB-C (up to 90W power delivery), DisplayPort 1.4, HDMI 2.0, RJ45 Ethernet'
      }),
      basePrice: 899.99,
      salePrice: 779.00,
      discountPercent: 13,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: null,
      tags: JSON.stringify(['Monitor', '4K', 'Display', 'Dell', 'USB-C', 'Productivity']),
      isFeatured: 0,
      rating: 4.91,
      reviewCount: 22,
      totalSales: 64,
      variants: [
        { name: '32-inch 4K IPS Black', sku: 'DELL-U3223QE-STD', attributes: { size: '32 inch' }, price: 779.00, stock: 18 }
      ]
    },
    {
      id: 'prod_logitech_mxmaster3s',
      sellerId: sellerStoreId,
      categoryId: 'cat_electronics',
      brandId: 'br_logitech',
      title: 'Logitech MX Master 3S Performance Wireless Mouse',
      slug: 'logitech-mx-master-3s-performance-mouse',
      description: 'An icon remastered with Quiet Clicks and 8,000 DPI track-on-glass sensor for more precision, tactility, and performance than ever.',
      specifications: JSON.stringify({
        'Sensor': 'Darkfield high precision (200 - 8000 DPI in increments of 50 DPI)',
        'Scroll Wheel': 'MagSpeed electromagnetic wheel with SmartShift',
        'Battery': 'Rechargeable Li-Po (500 mAh) up to 70 days on full charge',
        'Connectivity': 'Bluetooth Low Energy & Logi Bolt USB Receiver',
        'Weight': '141 g'
      }),
      basePrice: 99.99,
      salePrice: 89.99,
      discountPercent: 10,
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80'
      ]),
      videoUrl: null,
      tags: JSON.stringify(['Mouse', 'Logitech', 'Wireless', 'Ergonomic', 'Productivity']),
      isFeatured: 0,
      rating: 4.86,
      reviewCount: 47,
      totalSales: 310,
      variants: [
        { name: 'Graphite', sku: 'LOGI-MX3S-GRP', attributes: { color: 'Graphite' }, price: 89.99, stock: 50 },
        { name: 'Pale Gray', sku: 'LOGI-MX3S-GRY', attributes: { color: 'Pale Gray' }, price: 89.99, stock: 30 }
      ]
    }
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, seller_id, category_id, brand_id, title, slug, description, specifications,
      base_price, sale_price, discount_percent, images, video_url, tags, is_featured,
      status, rating, review_count, total_sales, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO product_variants (
      id, product_id, name, sku, attributes, price, stock_quantity, reserved_quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLog = db.prepare(`
    INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, reason, previous_stock, new_stock, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of products) {
    insertProduct.run(
      p.id,
      p.sellerId,
      p.categoryId,
      p.brandId,
      p.title,
      p.slug,
      p.description,
      p.specifications,
      p.basePrice,
      p.salePrice,
      p.discountPercent,
      p.images,
      p.videoUrl,
      p.tags,
      p.isFeatured,
      'APPROVED',
      p.rating,
      p.reviewCount,
      p.totalSales,
      now,
      now
    );

    let vIdx = 1;
    for (const v of p.variants) {
      const vId = `${p.id}_var_${vIdx++}`;
      insertVariant.run(
        vId,
        p.id,
        v.name,
        v.sku,
        JSON.stringify(v.attributes),
        v.price,
        v.stock,
        0
      );

      insertLog.run(
        `log_${vId}_init`,
        p.id,
        vId,
        v.stock,
        'Initial inventory warehouse intake',
        0,
        v.stock,
        now
      );
    }
  }

  // 6. Seed Coupons
  const coupons = [
    { code: 'WELCOME10', type: 'PERCENTAGE', val: 10, min: 50, max: 100 },
    { code: 'FLAT50', type: 'FIXED', val: 50, min: 250, max: 50 },
    { code: 'MEGA25', type: 'PERCENTAGE', val: 25, min: 500, max: 200 },
  ];

  const insertCoupon = db.prepare(`
    INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, expiry_date, usage_limit, times_used, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  let cIdx = 1;
  for (const c of coupons) {
    insertCoupon.run(
      `cpn_${cIdx++}`,
      c.code,
      c.type,
      c.val,
      c.min,
      c.max,
      '2028-12-31T23:59:59Z',
      5000,
      14,
      now
    );
  }

  // 7. Seed Reviews
  const reviews = [
    {
      prodId: 'prod_sony_wh1000xm5',
      rating: 5,
      title: 'Flawless noise cancellation on long flights',
      comment: 'I fly transatlantic almost every month and the XM5s make airplane engine hum disappear completely. Super lightweight clamp force compared to the XM4.',
      author: 'Jonathan C.'
    },
    {
      prodId: 'prod_sony_wh1000xm5',
      rating: 5,
      title: 'Mic clarity for Zoom calls is unmatched',
      comment: 'Finally headphones where my coworkers don’t complain about background construction noise. Seamless multipoint switching between my Mac and iPhone.',
      author: 'Sarah M.'
    },
    {
      prodId: 'prod_apple_macbook_m3',
      rating: 5,
      title: 'Insanely fast and silent. No fan noise ever!',
      comment: 'Upgraded from an Intel MacBook Pro. The battery lasts two entire work days of coding and Figma without even plugging into a wall charger. Unbelievable.',
      author: 'David L.'
    },
    {
      prodId: 'prod_nike_pegasus40',
      rating: 5,
      title: 'Comfortable daily trainer right out of the box',
      comment: 'Put 120 miles on them already. Great arch support and the dual Zoom Air units provide the right bounce without being overly mushy.',
      author: 'Emily K.'
    }
  ];

  const insertReview = db.prepare(`
    INSERT INTO reviews (id, product_id, user_id, rating, title, comment, is_verified_purchase, status, helpful_votes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, 'APPROVED', ?, ?)
  `);

  let rIdx = 1;
  for (const r of reviews) {
    insertReview.run(
      `rev_${rIdx++}`,
      r.prodId,
      customerId,
      r.rating,
      r.title,
      r.comment,
      Math.floor(Math.random() * 15) + 3,
      now
    );
  }

  // 8. Seed sample orders for customer
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, order_number, user_id, shipping_address, delivery_method, subtotal, discount_amount,
      shipping_fee, tax_amount, total_amount, payment_status, payment_method, payment_intent_id,
      order_status, tracking_number, carrier, estimated_delivery, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (id, order_id, product_id, variant_id, seller_id, title, variant_name, price, quantity, total_price, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const orderId1 = 'ord_demo_001';
  insertOrder.run(
    orderId1,
    'ORD-2026-98214',
    customerId,
    JSON.stringify({
      fullName: 'Alex Rivera',
      addressLine1: '742 Evergreen Terrace',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98101',
      country: 'United States',
      phone: '+1 (555) 839-2041'
    }),
    'EXPRESS',
    348.00,
    34.80,
    12.00,
    26.02,
    351.22,
    'PAID',
    'CARD',
    'pi_simulated_94821',
    'SHIPPED',
    'TRK9842109284',
    'FedEx Priority',
    'In Transit - Expected Tomorrow by 4:30 PM',
    new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    now
  );

  insertOrderItem.run(
    'item_demo_001',
    orderId1,
    'prod_sony_wh1000xm5',
    'prod_sony_wh1000xm5_var_1',
    sellerStoreId,
    'Sony WH-1000XM5 Noise Canceling Headphones',
    'Midnight Black',
    348.00,
    1,
    348.00,
    'SHIPPED'
  );

  db.prepare(`
    INSERT INTO order_status_history (id, order_id, status, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run('osh_1', orderId1, 'PAID', 'Payment successfully authorized via Stripe Gateway', new Date(Date.now() - 36 * 3600 * 1000).toISOString());

  db.prepare(`
    INSERT INTO order_status_history (id, order_id, status, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run('osh_2', orderId1, 'PROCESSING', 'Fulfillment center picked and packed inventory', new Date(Date.now() - 24 * 3600 * 1000).toISOString());

  db.prepare(`
    INSERT INTO order_status_history (id, order_id, status, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run('osh_3', orderId1, 'SHIPPED', 'Carrier FedEx picked up package (Tracking #TRK9842109284)', new Date(Date.now() - 8 * 3600 * 1000).toISOString());

  // 9. Seed notifications
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, link, read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    'notif_001',
    customerId,
    'ORDER_SHIPPED',
    'Package on its way!',
    'Your order #ORD-2026-98214 (Sony WH-1000XM5) has shipped with FedEx Priority.',
    '/orders/ord_demo_001',
    now
  );

  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, link, read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    'notif_002',
    adminId,
    'SELLER_ACTIVITY',
    'High Volume Alert',
    'Apex Sound & Tech has reached $48,000+ GMV milestone.',
    '/admin/sellers',
    now
  );

  console.log('[Marketplace DB] Initial tables and rich catalog seeded successfully.');
}
