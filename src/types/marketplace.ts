export type UserRole = 'CUSTOMER' | 'SELLER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  address?: string;
  sellerId?: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  attributes: Record<string, string>;
  price: number;
  stockQuantity: number;
  availableQuantity: number;
  image?: string;
}

export interface Review {
  id: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  createdAt: string;
  userName: string;
  userAvatar?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  specifications?: Record<string, string>;
  basePrice: number;
  salePrice: number;
  discountPercent: number;
  images: string[];
  videoUrl?: string;
  tags: string[];
  isFeatured: boolean;
  rating: number;
  reviewCount: number;
  totalSales: number;
  totalStock?: number;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  brand?: {
    id: string;
    name: string;
    slug: string;
    logo?: string;
  } | null;
  seller?: {
    id: string;
    storeName: string;
    storeSlug?: string;
    rating?: number;
    description?: string;
    logo?: string;
  };
  variants?: ProductVariant[];
  reviews?: Review[];
  relatedProducts?: Array<{
    id: string;
    title: string;
    slug: string;
    salePrice: number;
    basePrice: number;
    discountPercent: number;
    thumbnail: string;
    rating: number;
    reviewCount: number;
  }>;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  product_count?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  product_count?: number;
}

export interface CartItem {
  id: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  variantId?: string;
  variantName?: string;
  sku?: string;
  unitPrice: number;
  quantity: number;
  itemTotal: number;
  image: string;
  inStock: boolean;
  availableStock?: number;
  sellerName?: string;
}

export interface CartDetails {
  cartId: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  coupon?: {
    code: string;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    discountAmount: number;
  } | null;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  total: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productSlug?: string;
  title: string;
  variantName?: string;
  price: number;
  quantity: number;
  totalPrice: number;
  status: string;
  sellerName?: string;
  image: string;
}

export interface OrderStatusHistoryItem {
  status: string;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  deliveryMethod: 'STANDARD' | 'EXPRESS' | 'NEXT_DAY';
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  paymentMethod: string;
  orderStatus:
    | 'PENDING'
    | 'PAID'
    | 'CONFIRMED'
    | 'PROCESSING'
    | 'SHIPPED'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'CANCELLED'
    | 'REFUND_REQUESTED'
    | 'REFUNDED';
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
  shippingAddress: {
    fullName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  billingAddress?: any;
  createdAt: string;
  updatedAt?: string;
  itemCount?: number;
  items: OrderItem[];
  history?: OrderStatusHistoryItem[];
}

export interface WishlistItem {
  wishlistId: string;
  id: string;
  title: string;
  slug: string;
  basePrice: number;
  salePrice: number;
  discountPercent: number;
  image: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  sellerName?: string;
  savedAt: string;
}
