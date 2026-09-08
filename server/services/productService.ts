import { db } from '../db/marketplaceDb.js';

export interface ProductFilterParams {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock?: boolean;
  featured?: boolean;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'popular' | 'newest';
  page?: number;
  limit?: number;
}

export function getProducts(params: ProductFilterParams) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 16));
  const offset = (page - 1) * limit;

  const conditions: string[] = ["p.status = 'APPROVED'"];
  const queryParams: any[] = [];

  if (params.search && params.search.trim().length > 0) {
    const term = `%${params.search.trim()}%`;
    conditions.push(`(p.title LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR b.name LIKE ? OR c.name LIKE ?)`);
    queryParams.push(term, term, term, term, term);
  }

  if (params.category) {
    conditions.push(`(c.slug = ? OR c.id = ?)`);
    queryParams.push(params.category, params.category);
  }

  if (params.brand) {
    conditions.push(`(b.slug = ? OR b.id = ?)`);
    queryParams.push(params.brand, params.brand);
  }

  if (params.minPrice !== undefined && !isNaN(params.minPrice)) {
    conditions.push(`p.sale_price >= ?`);
    queryParams.push(params.minPrice);
  }

  if (params.maxPrice !== undefined && !isNaN(params.maxPrice)) {
    conditions.push(`p.sale_price <= ?`);
    queryParams.push(params.maxPrice);
  }

  if (params.rating !== undefined && !isNaN(params.rating)) {
    conditions.push(`p.rating >= ?`);
    queryParams.push(params.rating);
  }

  if (params.featured) {
    conditions.push(`p.is_featured = 1`);
  }

  let sortClause = 'p.created_at DESC';
  if (params.sort === 'price_asc') sortClause = 'p.sale_price ASC';
  else if (params.sort === 'price_desc') sortClause = 'p.sale_price DESC';
  else if (params.sort === 'rating') sortClause = 'p.rating DESC';
  else if (params.sort === 'popular') sortClause = 'p.total_sales DESC';
  else if (params.sort === 'newest') sortClause = 'p.created_at DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Total count
  const countRow = db.prepare(`
    SELECT COUNT(DISTINCT p.id) as total
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    ${whereClause}
  `).get(...queryParams) as { total: number };

  const total = countRow ? countRow.total : 0;

  // Fetch paginated products
  const products = db.prepare(`
    SELECT 
      p.id, p.seller_id, p.category_id, p.brand_id, p.title, p.slug, p.description,
      p.specifications, p.base_price, p.sale_price, p.discount_percent, p.images,
      p.video_url, p.tags, p.is_featured, p.status, p.rating, p.review_count, p.total_sales,
      p.created_at,
      c.name as category_name, c.slug as category_slug,
      b.name as brand_name, b.slug as brand_slug,
      s.store_name, s.rating as seller_rating,
      (SELECT SUM(stock_quantity) FROM product_variants pv WHERE pv.product_id = p.id) as total_stock
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN sellers s ON s.id = p.seller_id
    ${whereClause}
    ORDER BY ${sortClause}
    LIMIT ? OFFSET ?
  `).all(...queryParams, limit, offset) as any[];

  // Format and parse JSON fields
  const formatted = products.map((p) => {
    let images: string[] = [];
    try { images = JSON.parse(p.images); } catch { images = []; }

    let tags: string[] = [];
    try { tags = JSON.parse(p.tags); } catch { tags = []; }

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
      tags,
      isFeatured: Boolean(p.is_featured),
      rating: p.rating,
      reviewCount: p.review_count,
      totalSales: p.total_sales,
      totalStock: p.total_stock !== null ? Number(p.total_stock) : 0,
      category: {
        id: p.category_id,
        name: p.category_name,
        slug: p.category_slug
      },
      brand: p.brand_id ? {
        id: p.brand_id,
        name: p.brand_name,
        slug: p.brand_slug
      } : null,
      seller: {
        id: p.seller_id,
        storeName: p.store_name,
        rating: p.seller_rating
      }
    };
  });

  return {
    products: formatted,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export function getProductBySlugOrId(identifier: string) {
  const product = db.prepare(`
    SELECT 
      p.*,
      c.name as category_name, c.slug as category_slug,
      b.name as brand_name, b.slug as brand_slug, b.logo as brand_logo,
      s.store_name, s.store_slug, s.rating as seller_rating, s.description as seller_desc, s.logo as seller_logo
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN sellers s ON s.id = p.seller_id
    WHERE p.slug = ? OR p.id = ?
  `).get(identifier, identifier) as any;

  if (!product) return null;

  // Get variants
  const variants = db.prepare(`
    SELECT id, product_id, name, sku, attributes, price, stock_quantity, reserved_quantity, image
    FROM product_variants
    WHERE product_id = ?
  `).all(product.id) as any[];

  // Get reviews
  const reviews = db.prepare(`
    SELECT r.id, r.rating, r.title, r.comment, r.is_verified_purchase, r.helpful_votes, r.created_at,
           u.name as user_name, u.avatar as user_avatar
    FROM reviews r
    JOIN users u ON u.id = r.user_id
    WHERE r.product_id = ? AND r.status = 'APPROVED'
    ORDER BY r.created_at DESC
    LIMIT 20
  `).all(product.id) as any[];

  // Get related products in same category
  const related = db.prepare(`
    SELECT p.id, p.title, p.slug, p.sale_price, p.base_price, p.discount_percent, p.images, p.rating, p.review_count
    FROM products p
    WHERE p.category_id = ? AND p.id != ? AND p.status = 'APPROVED'
    LIMIT 4
  `).all(product.category_id, product.id) as any[];

  let images: string[] = [];
  try { images = JSON.parse(product.images); } catch { images = []; }

  let specifications: Record<string, string> = {};
  try { specifications = JSON.parse(product.specifications); } catch { specifications = {}; }

  let tags: string[] = [];
  try { tags = JSON.parse(product.tags); } catch { tags = []; }

  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    description: product.description,
    specifications,
    basePrice: product.base_price,
    salePrice: product.sale_price,
    discountPercent: product.discount_percent,
    images,
    videoUrl: product.video_url,
    tags,
    isFeatured: Boolean(product.is_featured),
    rating: product.rating,
    reviewCount: product.review_count,
    totalSales: product.total_sales,
    category: {
      id: product.category_id,
      name: product.category_name,
      slug: product.category_slug
    },
    brand: product.brand_id ? {
      id: product.brand_id,
      name: product.brand_name,
      slug: product.brand_slug,
      logo: product.brand_logo
    } : null,
    seller: {
      id: product.seller_id,
      storeName: product.store_name,
      storeSlug: product.store_slug,
      rating: product.seller_rating,
      description: product.seller_desc,
      logo: product.seller_logo
    },
    variants: variants.map((v) => {
      let attrs = {};
      try { attrs = JSON.parse(v.attributes); } catch { attrs = {}; }
      return {
        id: v.id,
        name: v.name,
        sku: v.sku,
        attributes: attrs,
        price: v.price,
        stockQuantity: v.stock_quantity,
        availableQuantity: Math.max(0, v.stock_quantity - v.reserved_quantity),
        image: v.image
      };
    }),
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      isVerifiedPurchase: Boolean(r.is_verified_purchase),
      helpfulVotes: r.helpful_votes,
      createdAt: r.created_at,
      userName: r.user_name,
      userAvatar: r.user_avatar
    })),
    relatedProducts: related.map((r) => {
      let rImages: string[] = [];
      try { rImages = JSON.parse(r.images); } catch { rImages = []; }
      return {
        id: r.id,
        title: r.title,
        slug: r.slug,
        salePrice: r.sale_price,
        basePrice: r.base_price,
        discountPercent: r.discount_percent,
        thumbnail: rImages[0] || '',
        rating: r.rating,
        reviewCount: r.review_count
      };
    })
  };
}

export function getCategories() {
  return db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.status = 'APPROVED'
    GROUP BY c.id
    ORDER BY c.name ASC
  `).all() as any[];
}

export function getBrands() {
  return db.prepare(`
    SELECT b.*, COUNT(p.id) as product_count
    FROM brands b
    LEFT JOIN products p ON p.brand_id = b.id AND p.status = 'APPROVED'
    GROUP BY b.id
    ORDER BY b.name ASC
  `).all() as any[];
}

export function getSearchSuggestions(query: string) {
  if (!query || query.trim().length < 2) return [];

  const term = `%${query.trim()}%`;
  const products = db.prepare(`
    SELECT id, title, slug, sale_price, images
    FROM products
    WHERE (title LIKE ? OR tags LIKE ?) AND status = 'APPROVED'
    LIMIT 6
  `).all(term, term) as any[];

  return products.map((p) => {
    let images: string[] = [];
    try { images = JSON.parse(p.images); } catch { images = []; }
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      price: p.sale_price,
      image: images[0] || ''
    };
  });
}
