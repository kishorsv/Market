// /lib/broker/index.ts
// Production Broker Provider abstraction & Paper Trading engine

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'SL' | 'SL_MARKET';
export type ProductType = 'CNC' | 'MIS' | 'NRML'; // Cash & Carry (Delivery), Intraday, Normal (F&O)
export type OrderStatus = 'PENDING' | 'TRIGGER_PENDING' | 'OPEN' | 'COMPLETE' | 'CANCELLED' | 'REJECTED';
export type TradingMode = 'PAPER' | 'REAL';

export interface BrokerProfile {
  brokerId: string;
  brokerName: string;
  clientId: string;
  clientName: string;
  email: string;
  isConnected: boolean;
  tradingMode: TradingMode;
  exchangesAllowed: string[];
}

export interface BrokerFunds {
  availableMargin: number;
  usedMargin: number;
  totalCash: number;
  unrealizedPnL: number;
  realizedPnL: number;
  currency: string;
}

export interface PositionItem {
  id: string;
  symbol: string;
  exchange: string;
  product: ProductType;
  quantity: number; // Positive for long, negative for short
  averagePrice: number;
  lastPrice: number;
  unrealizedPnL: number;
  realizedPnL: number;
  pnlPercent: number;
  tradingMode: TradingMode;
  updatedAt: string;
}

export interface HoldingItem {
  symbol: string;
  exchange: string;
  quantity: number;
  averagePrice: number;
  lastPrice: number;
  currentValue: number;
  investedValue: number;
  pnl: number;
  pnlPercent: number;
  dayChange: number;
  dayChangePercent: number;
}

export interface OrderRequest {
  symbol: string;
  exchange: string;
  side: OrderSide;
  orderType: OrderType;
  product: ProductType;
  quantity: number;
  price?: number;
  triggerPrice?: number;
  validity?: 'DAY' | 'IOC';
  tradingMode: TradingMode;
}

export interface OrderItem {
  id: string;
  symbol: string;
  exchange: string;
  side: OrderSide;
  orderType: OrderType;
  product: ProductType;
  quantity: number;
  filledQuantity: number;
  price: number;
  triggerPrice?: number;
  status: OrderStatus;
  statusMessage?: string;
  tradingMode: TradingMode;
  charges?: {
    brokerage: number;
    stt: number;
    exchangeTurnover: number;
    gst: number;
    sebiTurnover: number;
    stampDuty: number;
    totalCharges: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrderEstimate {
  symbol: string;
  side: OrderSide;
  quantity: number;
  price: number;
  orderValue: number;
  requiredMargin: number;
  charges: {
    brokerage: number;
    stt: number;
    exchangeTurnover: number;
    gst: number;
    sebiTurnover: number;
    stampDuty: number;
    totalCharges: number;
  };
  netPayableOrReceivable: number;
}

// Calculate realistic Indian statutory regulatory charges (STT, GST, Exchange, SEBI, Stamp Duty)
export function calculateOrderCharges(side: OrderSide, product: ProductType, quantity: number, price: number): OrderEstimate['charges'] {
  const turnover = quantity * price;
  const brokerage = product === 'CNC' ? 0 : Math.min(20, turnover * 0.0003); // Zero brokerage on delivery, flat 20 or 0.03% intraday

  // Securities Transaction Tax (STT)
  let stt = 0;
  if (product === 'CNC') {
    stt = turnover * 0.001; // 0.1% on buy & sell delivery
  } else if (product === 'MIS') {
    stt = side === 'SELL' ? turnover * 0.00025 : 0; // 0.025% on sell intraday
  } else if (product === 'NRML') {
    stt = side === 'SELL' ? turnover * 0.000625 : 0; // F&O options/futures
  }

  const exchangeTurnover = turnover * 0.0000345;
  const sebiTurnover = turnover * 0.000001;
  const stampDuty = side === 'BUY' ? turnover * 0.00015 : 0;
  const gst = (brokerage + exchangeTurnover + sebiTurnover) * 0.18;

  const totalCharges = Number((brokerage + stt + exchangeTurnover + sebiTurnover + stampDuty + gst).toFixed(2));

  return {
    brokerage: Number(brokerage.toFixed(2)),
    stt: Number(stt.toFixed(2)),
    exchangeTurnover: Number(exchangeTurnover.toFixed(2)),
    gst: Number(gst.toFixed(2)),
    sebiTurnover: Number(sebiTurnover.toFixed(2)),
    stampDuty: Number(stampDuty.toFixed(2)),
    totalCharges,
  };
}

export interface BrokerProvider {
  name: string;
  isConfigured(): boolean;
  connectAccount(): Promise<{ authUrl?: string; success: boolean; message: string }>;
  getProfile(): Promise<BrokerProfile>;
  getFunds(): Promise<BrokerFunds>;
  getPositions(): Promise<PositionItem[]>;
  getHoldings(): Promise<HoldingItem[]>;
  getOrders(): Promise<OrderItem[]>;
  getOrderStatus(orderId: string): Promise<OrderItem | null>;
  placeOrder(req: OrderRequest): Promise<OrderItem>;
  modifyOrder(orderId: string, quantity: number, price: number): Promise<OrderItem>;
  cancelOrder(orderId: string): Promise<OrderItem>;
}

// In-Memory Paper Trading State Manager
class PaperTradingEngine implements BrokerProvider {
  public name = 'Simulated Institutional Sandbox (Paper Trading)';
  private cash = 1000000; // ₹10,00,000 initial virtual capital
  private orders: OrderItem[] = [
    {
      id: 'ord-p1',
      symbol: 'RELIANCE',
      exchange: 'NSE',
      side: 'BUY',
      orderType: 'LIMIT',
      product: 'CNC',
      quantity: 50,
      filledQuantity: 50,
      price: 2915.0,
      status: 'COMPLETE',
      tradingMode: 'PAPER',
      createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    },
    {
      id: 'ord-p2',
      symbol: 'TCS',
      exchange: 'NSE',
      side: 'BUY',
      orderType: 'LIMIT',
      product: 'CNC',
      quantity: 25,
      filledQuantity: 25,
      price: 3950.0,
      status: 'COMPLETE',
      tradingMode: 'PAPER',
      createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    },
  ];

  private positions: PositionItem[] = [
    {
      id: 'pos-1',
      symbol: 'NIFTY-SEP-FUT',
      exchange: 'NFO',
      product: 'NRML',
      quantity: 50,
      averagePrice: 22520.0,
      lastPrice: 22636.85,
      unrealizedPnL: 5842.5,
      realizedPnL: 0,
      pnlPercent: 0.52,
      tradingMode: 'PAPER',
      updatedAt: new Date().toISOString(),
    },
  ];

  private holdings: HoldingItem[] = [
    {
      symbol: 'RELIANCE',
      exchange: 'NSE',
      quantity: 50,
      averagePrice: 2915.0,
      lastPrice: 2940.5,
      investedValue: 145750.0,
      currentValue: 147025.0,
      pnl: 1275.0,
      pnlPercent: 0.87,
      dayChange: 28.4,
      dayChangePercent: 0.98,
    },
    {
      symbol: 'TCS',
      exchange: 'NSE',
      quantity: 25,
      averagePrice: 3950.0,
      lastPrice: 3980.2,
      investedValue: 98750.0,
      currentValue: 99505.0,
      pnl: 755.0,
      pnlPercent: 0.76,
      dayChange: -12.5,
      dayChangePercent: -0.31,
    },
  ];

  public isConfigured(): boolean {
    return true;
  }

  public async connectAccount() {
    return {
      success: true,
      message: 'Paper Trading account active. Simulation capital allocated.',
    };
  }

  public async getProfile(): Promise<BrokerProfile> {
    return {
      brokerId: 'PAPER_SIM',
      brokerName: 'Paper Trading Engine',
      clientId: 'SIM-998822',
      clientName: 'Institutional Paper Trader',
      email: 'trader@simulation.local',
      isConnected: true,
      tradingMode: 'PAPER',
      exchangesAllowed: ['NSE', 'BSE', 'NFO', 'MCX'],
    };
  }

  public async getFunds(): Promise<BrokerFunds> {
    const unrealized = this.positions.reduce((acc, p) => acc + p.unrealizedPnL, 0) +
      this.holdings.reduce((acc, h) => acc + h.pnl, 0);

    const usedMargin = this.holdings.reduce((acc, h) => acc + h.investedValue, 0) +
      this.positions.reduce((acc, p) => acc + Math.abs(p.quantity * p.averagePrice * 0.15), 0);

    return {
      availableMargin: Number((this.cash - usedMargin).toFixed(2)),
      usedMargin: Number(usedMargin.toFixed(2)),
      totalCash: this.cash,
      unrealizedPnL: Number(unrealized.toFixed(2)),
      realizedPnL: 3450.0,
      currency: 'INR',
    };
  }

  public async getPositions(): Promise<PositionItem[]> {
    return this.positions;
  }

  public async getHoldings(): Promise<HoldingItem[]> {
    return this.holdings;
  }

  public async getOrders(): Promise<OrderItem[]> {
    return this.orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async getOrderStatus(orderId: string): Promise<OrderItem | null> {
    return this.orders.find((o) => o.id === orderId) || null;
  }

  public async placeOrder(req: OrderRequest): Promise<OrderItem> {
    // Server-side validation
    if (!req.symbol || !req.quantity || req.quantity <= 0) {
      throw new Error('Invalid order: symbol and positive quantity are required');
    }

    const price = req.price && req.price > 0 ? req.price : 1000.0;
    const charges = calculateOrderCharges(req.side, req.product, req.quantity, price);
    const orderValue = req.quantity * price;

    if (req.side === 'BUY' && orderValue + charges.totalCharges > this.cash) {
      throw new Error(`Insufficient simulated margin. Required: ₹${(orderValue + charges.totalCharges).toFixed(2)}, Available: ₹${this.cash.toFixed(2)}`);
    }

    const newOrder: OrderItem = {
      id: `ord-${Date.now().toString(36)}`,
      symbol: req.symbol.toUpperCase(),
      exchange: req.exchange || 'NSE',
      side: req.side,
      orderType: req.orderType,
      product: req.product,
      quantity: req.quantity,
      filledQuantity: req.orderType === 'MARKET' ? req.quantity : 0,
      price,
      triggerPrice: req.triggerPrice,
      status: req.orderType === 'MARKET' ? 'COMPLETE' : 'OPEN',
      tradingMode: 'PAPER',
      charges,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.orders.unshift(newOrder);

    // If filled, update simulated positions or holdings
    if (newOrder.status === 'COMPLETE') {
      if (req.product === 'CNC') {
        const existingHolding = this.holdings.find((h) => h.symbol === newOrder.symbol);
        if (existingHolding) {
          if (req.side === 'BUY') {
            const totalQty = existingHolding.quantity + req.quantity;
            existingHolding.averagePrice = Number(
              ((existingHolding.investedValue + orderValue) / totalQty).toFixed(2)
            );
            existingHolding.quantity = totalQty;
            existingHolding.investedValue += orderValue;
          } else {
            existingHolding.quantity = Math.max(0, existingHolding.quantity - req.quantity);
          }
        } else if (req.side === 'BUY') {
          this.holdings.push({
            symbol: newOrder.symbol,
            exchange: newOrder.exchange,
            quantity: req.quantity,
            averagePrice: price,
            lastPrice: price,
            investedValue: orderValue,
            currentValue: orderValue,
            pnl: 0,
            pnlPercent: 0,
            dayChange: 0,
            dayChangePercent: 0,
          });
        }
      }
    }

    return newOrder;
  }

  public async modifyOrder(orderId: string, quantity: number, price: number): Promise<OrderItem> {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    if (order.status !== 'OPEN' && order.status !== 'PENDING') {
      throw new Error(`Cannot modify order with status ${order.status}`);
    }

    order.quantity = quantity;
    order.price = price;
    order.updatedAt = new Date().toISOString();
    return order;
  }

  public async cancelOrder(orderId: string): Promise<OrderItem> {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    if (order.status !== 'OPEN' && order.status !== 'PENDING') {
      throw new Error(`Cannot cancel order with status ${order.status}`);
    }

    order.status = 'CANCELLED';
    order.statusMessage = 'Cancelled by user';
    order.updatedAt = new Date().toISOString();
    return order;
  }
}

export const paperBroker = new PaperTradingEngine();
