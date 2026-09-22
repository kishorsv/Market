import { Response } from 'express';
import { query, execute, getOne, generateUUID } from '../db/marketDb';
import { marketDataProvider, NormalizedQuote } from './marketDataProvider';

interface SseClient {
  id: string;
  res: Response;
  userId?: string;
  subscribedSymbols: Set<string>;
  connectedAt: number;
}

class MarketRealtimeService {
  private clients: Map<string, SseClient> = new Map();
  private tickInterval: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private activeSymbols = ['NVDA', 'AAPL', 'MSFT', 'AMZN', 'TSLA', 'GOOGL', 'META', 'BTC', 'ETH', 'SPY', 'QQQ'];

  constructor() {
    this.startStreaming();
  }

  public addClient(res: Response, userId?: string, symbols?: string[]): string {
    const id = generateUUID();
    const subSymbols = new Set<string>(
      symbols && symbols.length > 0 ? symbols.map((s) => s.toUpperCase()) : this.activeSymbols
    );

    const client: SseClient = {
      id,
      res,
      userId,
      subscribedSymbols: subSymbols,
      connectedAt: Date.now(),
    };

    this.clients.set(id, client);

    // Initial welcome payload
    this.sendSseEvent(res, 'connected', {
      clientId: id,
      message: 'Real-time market streaming feed established',
      activeConnections: this.clients.size,
      serverTime: new Date().toISOString(),
    });

    res.on('close', () => {
      this.clients.delete(id);
    });

    return id;
  }

  public updateClientSubscriptions(clientId: string, symbols: string[]) {
    const client = this.clients.get(clientId);
    if (client) {
      client.subscribedSymbols = new Set(symbols.map((s) => s.toUpperCase()));
    }
  }

  private sendSseEvent(res: Response, event: string, data: any) {
    try {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch {
      // Socket closed
    }
  }

  public broadcast(event: string, data: any) {
    for (const [, client] of this.clients) {
      this.sendSseEvent(client.res, event, data);
    }
  }

  public sendToUser(userId: string, event: string, data: any) {
    for (const [, client] of this.clients) {
      if (client.userId === userId) {
        this.sendSseEvent(client.res, event, data);
      }
    }
  }

  private startStreaming() {
    // 1. Regular market tick & alert evaluation every 3.5s
    this.tickInterval = setInterval(async () => {
      try {
        await this.streamMarketTicks();
      } catch (err: any) {
        console.warn('[Realtime] Tick stream error:', err?.message || err);
      }
    }, 3500);

    // 2. Heartbeat ping every 15s to keep connections alive
    this.heartbeatInterval = setInterval(() => {
      this.broadcast('heartbeat', {
        serverTime: new Date().toISOString(),
        connections: this.clients.size,
        status: 'HEALTHY',
      });
    }, 15000);
  }

  private async streamMarketTicks() {
    if (this.clients.size === 0) return;

    // Pick 3 random symbols to emit updates for to emulate realistic market cadence
    const shuffled = [...this.activeSymbols].sort(() => 0.5 - Math.random());
    const targetSymbols = shuffled.slice(0, 3);

    for (const sym of targetSymbols) {
      const quote = await marketDataProvider.getQuote(sym);

      // Send to clients subscribed to this symbol
      for (const [, client] of this.clients) {
        if (client.subscribedSymbols.has(sym)) {
          this.sendSseEvent(client.res, 'ticker_update', quote);
        }
      }

      // Trigger Alert Engine
      await this.evaluateAlerts(quote);
    }
  }

  // ---------------------------------------------------------------------------
  // ALERT EVALUATION ENGINE
  // ---------------------------------------------------------------------------
  private async evaluateAlerts(quote: NormalizedQuote) {
    try {
      const activeAlerts = await query<any>(
        `SELECT a.*, u.id as user_id, u.email
         FROM alerts a
         JOIN users u ON a.user_id = u.id
         WHERE a.symbol = ? AND a.is_active = 1 AND a.is_triggered = 0`,
        [quote.symbol]
      );

      if (!activeAlerts || activeAlerts.length === 0) return;

      const now = new Date().toISOString();

      for (const alert of activeAlerts) {
        let isTriggered = false;
        let triggerHeadline = '';
        const threshold = Number(alert.threshold);

        switch (alert.condition_type) {
          case 'PRICE_ABOVE':
            if (quote.price >= threshold) {
              isTriggered = true;
              triggerHeadline = `${quote.symbol} price rose above $${threshold.toFixed(2)} (Now $${quote.price.toFixed(2)})`;
            }
            break;
          case 'PRICE_BELOW':
            if (quote.price <= threshold) {
              isTriggered = true;
              triggerHeadline = `${quote.symbol} price dropped below $${threshold.toFixed(2)} (Now $${quote.price.toFixed(2)})`;
            }
            break;
          case 'PERCENT_CHANGE_UP':
            if (quote.changePercent >= threshold) {
              isTriggered = true;
              triggerHeadline = `${quote.symbol} gained +${quote.changePercent.toFixed(2)}% surpassing alert threshold +${threshold}%`;
            }
            break;
          case 'PERCENT_CHANGE_DOWN':
            if (quote.changePercent <= -threshold) {
              isTriggered = true;
              triggerHeadline = `${quote.symbol} declined ${quote.changePercent.toFixed(2)}% below alert threshold -${threshold}%`;
            }
            break;
          case 'VOLUME_SURGE':
            if (quote.volume >= threshold) {
              isTriggered = true;
              triggerHeadline = `${quote.symbol} volume reached ${(quote.volume / 1e6).toFixed(1)}M shares`;
            }
            break;
        }

        if (isTriggered) {
          console.log(`[AlertEngine] Triggered alert ${alert.id} for user ${alert.user_id} on ${quote.symbol}`);

          // Mark alert as triggered
          await execute(
            `UPDATE alerts
             SET is_triggered = 1, is_active = 0, triggered_at = ?, updated_at = ?
             WHERE id = ?`,
            [now, now, alert.id]
          );

          // Insert Notification
          const notifId = generateUUID();
          await execute(
            `INSERT INTO notifications (id, user_id, title, message, type, severity, related_symbol, is_read, created_at)
             VALUES (?, ?, ?, ?, 'ALERT', 'WARNING', ?, 0, ?)`,
            [notifId, alert.user_id, `Alert Triggered: ${quote.symbol}`, triggerHeadline, quote.symbol, now]
          );

          // Push event over SSE to the specific user and broadcast to subscribers
          const eventPayload = {
            alertId: alert.id,
            notificationId: notifId,
            symbol: quote.symbol,
            price: quote.price,
            threshold,
            headline: triggerHeadline,
            triggeredAt: now,
          };

          this.sendToUser(alert.user_id, 'alert_triggered', eventPayload);
          this.broadcast('notification', {
            id: notifId,
            userId: alert.user_id,
            title: `Alert Triggered: ${quote.symbol}`,
            message: triggerHeadline,
            type: 'ALERT',
            severity: 'WARNING',
            relatedSymbol: quote.symbol,
            isRead: false,
            createdAt: now,
          });
        }
      }
    } catch (err: any) {
      console.warn('[AlertEngine] Error evaluating alerts:', err?.message || err);
    }
  }

  public stop() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
  }
}

export const marketRealtimeService = new MarketRealtimeService();
