import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query, execute, getOne, generateUUID } from '../db/marketDb';
import { marketDataProvider } from '../services/marketDataProvider';
import { marketRealtimeService } from '../services/marketRealtimeService';
import { activeMarketDataProvider } from '../../lib/market-data';
import { analyticsService } from '../services/analyticsService';
import { paperBroker, calculateOrderCharges } from '../../lib/broker';
import { askAiMarketCopilot } from '../../lib/ai/groq';
import { cacheService } from '../services/cacheService';
import { supabaseService } from '../services/supabaseService';
import { upstoxService } from '../services/upstoxService';

export const marketRouter = express.Router();

// Helper to extract authenticated user or fall back to demo user
async function resolveUser(req: Request): Promise<{ id: string; email: string; name: string; role: string }> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '').trim();
    const user = await getOne<any>('SELECT id, email, name, role FROM users WHERE id = ?', [token]);
    if (user) return user;
  }

  // Check demo user
  const demoUser = await getOne<any>('SELECT id, email, name, role FROM users WHERE email = ?', ['trader@nexora.ai']);
  if (demoUser) return demoUser;

  // Fallback to first user in database
  const firstUser = await getOne<any>('SELECT id, email, name, role FROM users LIMIT 1');
  if (firstUser) return firstUser;

  throw new Error('No user context available');
}

// =============================================================================
// AUTHENTICATION & USER PROFILE
// =============================================================================

marketRouter.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required.' });
    }

    const existing = await getOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing) {
      return res.status(409).json({ error: 'User with this email already exists.' });
    }

    const userId = generateUUID();
    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();

    await execute(
      `INSERT INTO users (id, email, password_hash, name, role, email_verified, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'ADMIN', 1, ?, ?)`,
      [userId, email.toLowerCase().trim(), passwordHash, name.trim(), now, now]
    );

    // Create Profile
    await execute(
      `INSERT INTO profiles (id, user_id, username, full_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateUUID(), userId, email.split('@')[0], name.trim(), now, now]
    );

    // Create default preferences
    await execute(
      `INSERT INTO user_preferences (id, user_id, theme, created_at, updated_at)
       VALUES (?, ?, 'deep-space', ?, ?)`,
      [generateUUID(), userId, now, now]
    );

    // Create default portfolio
    await execute(
      `INSERT INTO portfolios (id, user_id, name, description, initial_cash, cash_balance, created_at, updated_at)
       VALUES (?, ?, 'Main Portfolio', 'Default active trading portfolio', 100000.0, 100000.0, ?, ?)`,
      [generateUUID(), userId, now, now]
    );

    // Create default watchlist
    await execute(
      `INSERT INTO watchlists (id, user_id, name, is_default, created_at, updated_at)
       VALUES (?, ?, 'Primary Watchlist', 1, ?, ?)`,
      [generateUUID(), userId, now, now]
    );

    res.status(201).json({
      user: { id: userId, email: email.toLowerCase().trim(), name, role: 'ADMIN' },
      token: userId,
      message: 'Account created successfully',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

marketRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await getOne<any>('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or credentials.' });
    }

    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password.' });
    }

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, avatarUrl: user.avatar_url },
      token: user.id,
      message: 'Signed in successfully',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Authentication error' });
  }
});

marketRouter.get('/auth/me', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const profile = await getOne<any>('SELECT * FROM profiles WHERE user_id = ?', [user.id]);
    const prefs = await getOne<any>('SELECT * FROM user_preferences WHERE user_id = ?', [user.id]);

    res.json({
      user,
      profile: profile || {},
      preferences: prefs || { theme: 'deep-space', sound_alerts: true, push_notifications: true },
    });
  } catch (err: any) {
    res.status(401).json({ error: err.message || 'Unauthorized' });
  }
});

marketRouter.post('/auth/logout', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Logged out successfully' });
});

marketRouter.get('/user/profile', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const profile = await getOne<any>('SELECT * FROM profiles WHERE user_id = ?', [user.id]);
    res.json({ user, profile: profile || {} });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.patch('/user/profile', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { fullName, bio, experienceLevel, defaultCurrency, riskTolerance } = req.body;
    const now = new Date().toISOString();

    await execute(
      `UPDATE profiles
       SET full_name = COALESCE(?, full_name),
           bio = COALESCE(?, bio),
           experience_level = COALESCE(?, experience_level),
           default_currency = COALESCE(?, default_currency),
           risk_tolerance = COALESCE(?, risk_tolerance),
           updated_at = ?
       WHERE user_id = ?`,
      [fullName, bio, experienceLevel, defaultCurrency, riskTolerance, now, user.id]
    );

    const updated = await getOne('SELECT * FROM profiles WHERE user_id = ?', [user.id]);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// MARKET DATA ENDPOINTS
// =============================================================================

marketRouter.get('/market/quote', async (req: Request, res: Response) => {
  try {
    const symbol = (req.query.symbol as string) || 'NVDA';
    const quote = await marketDataProvider.getQuote(symbol);
    res.json(quote);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch quote' });
  }
});

marketRouter.get('/market/history', async (req: Request, res: Response) => {
  try {
    const symbol = (req.query.symbol as string) || 'NVDA';
    const days = parseInt((req.query.days as string) || '90', 10);
    const history = await marketDataProvider.getHistory(symbol, Math.min(730, Math.max(7, days)));
    res.json(history);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to load history' });
  }
});

marketRouter.get('/market/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.query as string) || (req.query.q as string) || '';
    const results = await marketDataProvider.searchAssets(q);
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Search failed' });
  }
});

marketRouter.get('/market/movers', async (req: Request, res: Response) => {
  try {
    const movers = await marketDataProvider.getMovers();
    res.json(movers);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to load movers' });
  }
});

marketRouter.get('/market/news', async (req: Request, res: Response) => {
  try {
    const category = (req.query.category as string) || 'general';
    const symbol = req.query.symbol as string | undefined;
    const news = await marketDataProvider.getNews(category, symbol);
    res.json(news);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to load news' });
  }
});

marketRouter.get('/market/provider-status', (req: Request, res: Response) => {
  res.json(marketDataProvider.getStatus());
});

// =============================================================================
// WATCHLISTS ENDPOINTS
// =============================================================================

marketRouter.get('/watchlists', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const watchlists = await query<any>('SELECT * FROM watchlists WHERE user_id = ? ORDER BY is_default DESC, created_at ASC', [user.id]);

    const result = await Promise.all(
      watchlists.map(async (wl) => {
        const items = await query<any>(
          `SELECT wi.*, a.symbol, a.name, a.asset_type, a.sector
           FROM watchlist_items wi
           JOIN assets a ON wi.asset_id = a.id
           WHERE wi.watchlist_id = ?
           ORDER BY wi.display_order ASC`,
          [wl.id]
        );

        // Fetch live quotes for each item
        const itemsWithQuotes = await Promise.all(
          items.map(async (item) => {
            const quote = await marketDataProvider.getQuote(item.symbol);
            return {
              ...item,
              price: quote.price,
              change: quote.change,
              changePercent: quote.changePercent,
              volume: quote.volume,
            };
          })
        );

        return {
          ...wl,
          items: itemsWithQuotes,
        };
      })
    );

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/watchlists', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Watchlist name is required.' });

    const id = generateUUID();
    const now = new Date().toISOString();
    await execute(
      `INSERT INTO watchlists (id, user_id, name, description, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [id, user.id, name.trim(), description || '', now, now]
    );

    res.status(201).json({ id, name, description, items: [] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.patch('/watchlists/:id', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { name, description } = req.body;
    const now = new Date().toISOString();

    await execute(
      `UPDATE watchlists
       SET name = COALESCE(?, name), description = COALESCE(?, description), updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [name, description, now, req.params.id, user.id]
    );

    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.delete('/watchlists/:id', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    await execute('DELETE FROM watchlists WHERE id = ? AND user_id = ?', [req.params.id, user.id]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/watchlists/:id/items', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { symbol, notes, targetPrice } = req.body;
    if (!symbol) return res.status(400).json({ error: 'Symbol is required' });

    const sym = symbol.toUpperCase().trim();
    let asset = await getOne<any>('SELECT id FROM assets WHERE symbol = ?', [sym]);
    if (!asset) {
      // Auto-insert asset
      const quote = await marketDataProvider.getQuote(sym);
      const assetId = generateUUID();
      const now = new Date().toISOString();
      await execute(
        `INSERT INTO assets (id, symbol, name, asset_type, created_at, updated_at)
         VALUES (?, ?, ?, 'STOCK', ?, ?)`,
        [assetId, sym, quote.name || sym, now, now]
      );
      asset = { id: assetId };
    }

    const itemId = generateUUID();
    const now = new Date().toISOString();

    await execute(
      `INSERT OR REPLACE INTO watchlist_items (id, watchlist_id, asset_id, notes, target_price, added_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [itemId, req.params.id, asset.id, notes || null, targetPrice || null, now]
    );

    const quote = await marketDataProvider.getQuote(sym);
    res.status(201).json({
      id: itemId,
      watchlistId: req.params.id,
      assetId: asset.id,
      symbol: sym,
      notes,
      targetPrice,
      price: quote.price,
      change: quote.change,
      changePercent: quote.changePercent,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.delete('/watchlists/:id/items/:assetIdOrSymbol', async (req: Request, res: Response) => {
  try {
    const param = req.params.assetIdOrSymbol;
    const asset = await getOne<any>('SELECT id FROM assets WHERE id = ? OR symbol = ?', [param, param.toUpperCase()]);
    const targetAssetId = asset ? asset.id : param;

    await execute('DELETE FROM watchlist_items WHERE watchlist_id = ? AND asset_id = ?', [req.params.id, targetAssetId]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// PORTFOLIOS & TRANSACTIONS
// =============================================================================

marketRouter.get('/portfolios', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const portfolios = await query<any>('SELECT * FROM portfolios WHERE user_id = ? ORDER BY is_default DESC, created_at ASC', [user.id]);

    const result = await Promise.all(
      portfolios.map(async (p) => {
        const holdings = await query<any>(
          `SELECT pi.*, a.symbol, a.name, a.asset_type
           FROM portfolio_items pi
           JOIN assets a ON pi.asset_id = a.id
           WHERE pi.portfolio_id = ?`,
          [p.id]
        );

        let totalHoldingsValue = 0;
        let totalInvested = 0;

        const enrichedHoldings = await Promise.all(
          holdings.map(async (h) => {
            const quote = await marketDataProvider.getQuote(h.symbol);
            const shares = Number(h.shares);
            const currentPrice = quote.price;
            const currentValue = Number((shares * currentPrice).toFixed(2));
            const invested = Number(h.total_invested);
            const pnl = Number((currentValue - invested).toFixed(2));
            const pnlPercent = invested > 0 ? Number(((pnl / invested) * 100).toFixed(2)) : 0;

            totalHoldingsValue += currentValue;
            totalInvested += invested;

            return {
              ...h,
              currentPrice,
              currentValue,
              unrealizedPnl: pnl,
              unrealizedPnlPercent: pnlPercent,
              change: quote.change,
              changePercent: quote.changePercent,
            };
          })
        );

        const cashBalance = Number(p.cash_balance);
        const totalPortfolioValue = Number((cashBalance + totalHoldingsValue).toFixed(2));
        const totalPnl = Number((totalPortfolioValue - Number(p.initial_cash)).toFixed(2));
        const totalPnlPercent = Number(((totalPnl / Number(p.initial_cash)) * 100).toFixed(2));

        return {
          ...p,
          totalPortfolioValue,
          totalHoldingsValue: Number(totalHoldingsValue.toFixed(2)),
          totalInvested: Number(totalInvested.toFixed(2)),
          totalPnl,
          totalPnlPercent,
          holdings: enrichedHoldings,
        };
      })
    );

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/portfolios/:id/transactions', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const portfolioId = req.params.id;
    const { symbol, type, shares, pricePerShare, fee = 0, notes } = req.body;

    if (!symbol || !type || !shares) {
      return res.status(400).json({ error: 'Symbol, transaction type (BUY/SELL), and shares are required' });
    }

    const sym = symbol.toUpperCase().trim();
    const qty = Number(shares);
    const txType = type.toUpperCase();

    if (qty <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' });
    }

    const portfolio = await getOne<any>('SELECT * FROM portfolios WHERE id = ? AND user_id = ?', [portfolioId, user.id]);
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    // Get live quote or asset
    let asset = await getOne<any>('SELECT id FROM assets WHERE symbol = ?', [sym]);
    const quote = await marketDataProvider.getQuote(sym);
    const executionPrice = pricePerShare ? Number(pricePerShare) : quote.price;
    const totalAmount = Number((qty * executionPrice + Number(fee)).toFixed(2));

    if (!asset) {
      const newAssetId = generateUUID();
      const now = new Date().toISOString();
      await execute(
        `INSERT INTO assets (id, symbol, name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [newAssetId, sym, quote.name || sym, now, now]
      );
      asset = { id: newAssetId };
    }

    const now = new Date().toISOString();

    if (txType === 'BUY') {
      if (Number(portfolio.cash_balance) < totalAmount) {
        return res.status(400).json({ error: `Insufficient cash balance ($${portfolio.cash_balance}) to execute $${totalAmount} order` });
      }

      // Deduct cash
      await execute('UPDATE portfolios SET cash_balance = cash_balance - ?, updated_at = ? WHERE id = ?', [totalAmount, now, portfolioId]);

      // Update or insert position
      const existingPos = await getOne<any>('SELECT * FROM portfolio_items WHERE portfolio_id = ? AND asset_id = ?', [portfolioId, asset.id]);
      if (existingPos) {
        const oldShares = Number(existingPos.shares);
        const oldInvested = Number(existingPos.total_invested);
        const newShares = oldShares + qty;
        const newInvested = oldInvested + (qty * executionPrice);
        const avgPrice = Number((newInvested / newShares).toFixed(2));

        await execute(
          `UPDATE portfolio_items
           SET shares = ?, average_buy_price = ?, total_invested = ?, updated_at = ?
           WHERE id = ?`,
          [newShares, avgPrice, newInvested, now, existingPos.id]
        );
      } else {
        await execute(
          `INSERT INTO portfolio_items (id, portfolio_id, asset_id, shares, average_buy_price, total_invested, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [generateUUID(), portfolioId, asset.id, qty, executionPrice, qty * executionPrice, notes || null, now, now]
        );
      }
    } else if (txType === 'SELL') {
      const existingPos = await getOne<any>('SELECT * FROM portfolio_items WHERE portfolio_id = ? AND asset_id = ?', [portfolioId, asset.id]);
      if (!existingPos || Number(existingPos.shares) < qty) {
        return res.status(400).json({ error: `Cannot sell ${qty} shares: you only own ${existingPos?.shares || 0} shares` });
      }

      const netProceeds = Number((qty * executionPrice - Number(fee)).toFixed(2));
      await execute('UPDATE portfolios SET cash_balance = cash_balance + ?, updated_at = ? WHERE id = ?', [netProceeds, now, portfolioId]);

      const remainingShares = Number(existingPos.shares) - qty;
      if (remainingShares <= 0.000001) {
        await execute('DELETE FROM portfolio_items WHERE id = ?', [existingPos.id]);
      } else {
        const avgPrice = Number(existingPos.average_buy_price);
        const newInvested = Number((remainingShares * avgPrice).toFixed(2));
        await execute(
          `UPDATE portfolio_items
           SET shares = ?, total_invested = ?, updated_at = ?
           WHERE id = ?`,
          [remainingShares, newInvested, now, existingPos.id]
        );
      }
    }

    // Insert transaction record
    const txId = generateUUID();
    await execute(
      `INSERT INTO transactions (id, portfolio_id, user_id, asset_id, type, shares, price_per_share, total_amount, fee, notes, executed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [txId, portfolioId, user.id, asset.id, txType, qty, executionPrice, totalAmount, fee, notes || null, now]
    );

    // Push notification
    const notifId = generateUUID();
    await execute(
      `INSERT INTO notifications (id, user_id, title, message, type, severity, related_symbol, is_read, created_at)
       VALUES (?, ?, ?, ?, 'ORDER', 'SUCCESS', ?, 0, ?)`,
      [
        notifId,
        user.id,
        `Order Executed: ${txType} ${qty} ${sym}`,
        `Executed ${txType} order for ${qty} shares of ${sym} at $${executionPrice.toFixed(2)}`,
        sym,
        now,
      ]
    );

    marketRealtimeService.sendToUser(user.id, 'order_executed', {
      transactionId: txId,
      symbol: sym,
      type: txType,
      shares: qty,
      price: executionPrice,
      totalAmount,
    });

    res.status(201).json({
      status: 'executed',
      transactionId: txId,
      portfolioId,
      symbol: sym,
      type: txType,
      shares: qty,
      executionPrice,
      totalAmount,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// ALERTS ENDPOINTS
// =============================================================================

marketRouter.get('/alerts', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const alerts = await query<any>(
      `SELECT a.*, m.price as current_price, m.change_percent
       FROM alerts a
       LEFT JOIN assets ast ON a.asset_id = ast.id
       LEFT JOIN market_data m ON ast.id = m.asset_id
       WHERE a.user_id = ?
       ORDER BY a.is_active DESC, a.created_at DESC`,
      [user.id]
    );
    res.json(alerts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/alerts', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { symbol, conditionType, threshold, notes } = req.body;

    if (!symbol || !conditionType || threshold === undefined) {
      return res.status(400).json({ error: 'Symbol, conditionType, and threshold are required' });
    }

    const sym = symbol.toUpperCase().trim();
    const quote = await marketDataProvider.getQuote(sym);
    let asset = await getOne<any>('SELECT id FROM assets WHERE symbol = ?', [sym]);

    if (!asset) {
      const assetId = generateUUID();
      const now = new Date().toISOString();
      await execute(
        `INSERT INTO assets (id, symbol, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
        [assetId, sym, quote.name || sym, now, now]
      );
      asset = { id: assetId };
    }

    const alertId = generateUUID();
    const now = new Date().toISOString();

    await execute(
      `INSERT INTO alerts (id, user_id, asset_id, symbol, condition_type, threshold, reference_price, is_active, is_triggered, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
      [alertId, user.id, asset.id, sym, conditionType, Number(threshold), quote.price, notes || null, now, now]
    );

    res.status(201).json({
      id: alertId,
      symbol: sym,
      conditionType,
      threshold: Number(threshold),
      referencePrice: quote.price,
      isActive: true,
      createdAt: now,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.patch('/alerts/:id', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { isActive, threshold, conditionType, notes } = req.body;
    const now = new Date().toISOString();

    await execute(
      `UPDATE alerts
       SET is_active = COALESCE(?, is_active),
           threshold = COALESCE(?, threshold),
           condition_type = COALESCE(?, condition_type),
           notes = COALESCE(?, notes),
           updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [isActive !== undefined ? (isActive ? 1 : 0) : null, threshold, conditionType, notes, now, req.params.id, user.id]
    );

    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.delete('/alerts/:id', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    await execute('DELETE FROM alerts WHERE id = ? AND user_id = ?', [req.params.id, user.id]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// NOTIFICATIONS ENDPOINTS
// =============================================================================

marketRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const notifs = await query<any>(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.id]
    );
    res.json(notifs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.patch('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const now = new Date().toISOString();
    await execute(
      `UPDATE notifications
       SET is_read = 1, read_at = ?
       WHERE id = ? AND user_id = ?`,
      [now, req.params.id, user.id]
    );
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.patch('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const now = new Date().toISOString();
    await execute('UPDATE notifications SET is_read = 1, read_at = ? WHERE user_id = ?', [now, user.id]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.delete('/notifications/:id', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    await execute('DELETE FROM notifications WHERE id = ? AND user_id = ?', [req.params.id, user.id]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// FAVORITES ENDPOINTS
// =============================================================================

marketRouter.get('/favorites', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const favorites = await query<any>(
      `SELECT a.id, a.symbol, a.name, a.asset_type, m.price, m.change, m.change_percent
       FROM favorites f
       JOIN assets a ON f.asset_id = a.id
       LEFT JOIN market_data m ON a.id = m.asset_id
       WHERE f.user_id = ?`,
      [user.id]
    );
    res.json(favorites);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/favorites', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const { symbol } = req.body;
    if (!symbol) return res.status(400).json({ error: 'Symbol is required' });

    const sym = symbol.toUpperCase().trim();
    let asset = await getOne<any>('SELECT id FROM assets WHERE symbol = ?', [sym]);
    if (!asset) {
      const quote = await marketDataProvider.getQuote(sym);
      const assetId = generateUUID();
      const now = new Date().toISOString();
      await execute(
        `INSERT INTO assets (id, symbol, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
        [assetId, sym, quote.name || sym, now, now]
      );
      asset = { id: assetId };
    }

    await execute(
      `INSERT OR IGNORE INTO favorites (id, user_id, asset_id, created_at) VALUES (?, ?, ?, ?)`,
      [generateUUID(), user.id, asset.id, new Date().toISOString()]
    );

    res.status(201).json({ status: 'ok', symbol: sym });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.delete('/favorites/:symbolOrAssetId', async (req: Request, res: Response) => {
  try {
    const user = await resolveUser(req);
    const param = req.params.symbolOrAssetId;
    const asset = await getOne<any>('SELECT id FROM assets WHERE id = ? OR symbol = ?', [param, param.toUpperCase()]);
    const assetId = asset ? asset.id : param;

    await execute('DELETE FROM favorites WHERE user_id = ? AND asset_id = ?', [user.id, assetId]);
    res.json({ status: 'ok' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// REALTIME SERVER-SENT EVENTS (SSE)
// =============================================================================

marketRouter.get('/realtime/market', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const symbolsParam = (req.query.symbols as string) || '';
  const symbols = symbolsParam ? symbolsParam.split(',').map((s) => s.trim()) : undefined;
  const userId = req.query.userId as string | undefined;

  marketRealtimeService.addClient(res, userId, symbols);
});

// =============================================================================
// INSTITUTIONAL MARKET DATA ENDPOINTS (/lib/market-data)
// =============================================================================

marketRouter.get('/status', async (req: Request, res: Response) => {
  try {
    const exchange = (req.query.exchange as any) || 'NSE';
    const status = await activeMarketDataProvider.getMarketStatus(exchange);
    res.json(status);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/quotes', async (req: Request, res: Response) => {
  try {
    const symbolsParam = (req.query.symbols as string) || 'NIFTY 50,BANK NIFTY,SENSEX,RELIANCE,TCS,HDFCBANK,INFY';
    const symbols = symbolsParam.split(',').map((s) => s.trim());
    const quotes = await activeMarketDataProvider.getQuotes(symbols);
    res.json(quotes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/quote/:symbol', async (req: Request, res: Response) => {
  try {
    const quote = await activeMarketDataProvider.getQuote(req.params.symbol);
    res.json(quote);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/history/:symbol', async (req: Request, res: Response) => {
  try {
    const timeframe = (req.query.timeframe as string) || '1M';
    const candles = await activeMarketDataProvider.getHistoricalData(req.params.symbol, timeframe);
    res.json(candles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/depth/:symbol', async (req: Request, res: Response) => {
  try {
    const depth = await activeMarketDataProvider.getMarketDepth(req.params.symbol);
    res.json(depth);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/option-chain/:underlying', async (req: Request, res: Response) => {
  try {
    const expiry = req.query.expiry as string | undefined;
    const chain = await activeMarketDataProvider.getOptionChain(req.params.underlying, expiry);
    res.json(chain);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/futures/:underlying', async (req: Request, res: Response) => {
  try {
    const contracts = await activeMarketDataProvider.getFutures(req.params.underlying);
    res.json(contracts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const results = await activeMarketDataProvider.searchInstrument(q);
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/corporate-actions', async (req: Request, res: Response) => {
  try {
    const symbol = req.query.symbol as string | undefined;
    const actions = await activeMarketDataProvider.getCorporateActions(symbol);
    res.json(actions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// TECHNICAL ANALYSIS ENGINE (Programmatic Backend Computation)
// =============================================================================

marketRouter.get('/analytics/:symbol', async (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const timeframe = (req.query.timeframe as string) || '1M';
    const candles = await activeMarketDataProvider.getHistoricalData(symbol, timeframe);
    const summary = analyticsService.evaluate(symbol, candles);
    res.json(summary);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// BROKER INTEGRATION & PAPER TRADING ENGINE
// =============================================================================

marketRouter.get('/broker/profile', async (req: Request, res: Response) => {
  try {
    const profile = await paperBroker.getProfile();
    res.json(profile);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/broker/funds', async (req: Request, res: Response) => {
  try {
    if (upstoxService.isConfigured()) {
      const liveUpstox = await upstoxService.getFundsAndMargin();
      if (liveUpstox.isLive) {
        return res.json({
          availableCash: liveUpstox.availableMargin,
          usedMargin: liveUpstox.usedMargin,
          totalPortfolioValue: liveUpstox.totalCash,
          realizedPnL: 0,
          unrealizedPnL: 0,
          marginMultiplier: 5,
          mode: 'LIVE_UPSTOX',
        });
      }
    }
    const funds = await paperBroker.getFunds();
    res.json(funds);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/broker/positions', async (req: Request, res: Response) => {
  try {
    const positions = await paperBroker.getPositions();
    res.json(positions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/broker/holdings', async (req: Request, res: Response) => {
  try {
    const holdings = await paperBroker.getHoldings();
    res.json(holdings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.get('/broker/orders', async (req: Request, res: Response) => {
  try {
    const orders = await paperBroker.getOrders();
    res.json(orders);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/broker/estimate', (req: Request, res: Response) => {
  try {
    const { side, product, quantity, price } = req.body;
    if (!side || !product || !quantity || !price) {
      return res.status(400).json({ error: 'side, product, quantity, price are required' });
    }
    const charges = calculateOrderCharges(side, product, Number(quantity), Number(price));
    const orderValue = Number((Number(quantity) * Number(price)).toFixed(2));
    const net = side === 'BUY' ? orderValue + charges.totalCharges : orderValue - charges.totalCharges;

    res.json({
      orderValue,
      charges,
      netPayableOrReceivable: Number(net.toFixed(2)),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

marketRouter.post('/broker/order', async (req: Request, res: Response) => {
  try {
    const order = await paperBroker.placeOrder(req.body);
    res.status(201).json(order);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketRouter.put('/broker/order/:id', async (req: Request, res: Response) => {
  try {
    const { quantity, price } = req.body;
    const updated = await paperBroker.modifyOrder(req.params.id, Number(quantity), Number(price));
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

marketRouter.delete('/broker/order/:id', async (req: Request, res: Response) => {
  try {
    const cancelled = await paperBroker.cancelOrder(req.params.id);
    res.json(cancelled);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// =============================================================================
// AI MARKET COPILOT CHAT (/api/ai/chat)
// =============================================================================

marketRouter.post('/ai/chat', async (req: Request, res: Response) => {
  try {
    const { message, context, conversationHistory } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    const response = await askAiMarketCopilot({ message, context, conversationHistory });
    res.json(response);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// PLATFORM INTEGRATION TELEMETRY & STATUS
// (Supabase, Groq, Upstox, Upstash Redis, Cron)
// =============================================================================

marketRouter.get('/integrations/status', async (req: Request, res: Response) => {
  try {
    const supabaseHealth = await supabaseService.checkHealth();
    const cacheStatus = cacheService.getStatus();
    const upstoxStatus = upstoxService.getStatus();
    const hasGroq = Boolean(process.env.GROQ_API_KEY);
    const hasCronSecret = Boolean(process.env.CRON_SECRET);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || null;

    res.json({
      timestamp: new Date().toISOString(),
      supabase: {
        configured: supabaseService.getConfig().isConfigured,
        health: supabaseHealth.status,
        url: supabaseService.getConfig().url ? 'Set (Protected)' : 'Not Set',
      },
      groq: {
        configured: hasGroq,
        status: hasGroq ? 'ACTIVE' : 'SIMULATED_LPU',
      },
      upstox: {
        configured: upstoxStatus.configured,
        hasClientId: upstoxStatus.hasClientId,
        hasAccessToken: upstoxStatus.hasAccessToken,
      },
      upstashRedis: {
        configured: cacheStatus.upstashConnected,
        provider: cacheStatus.provider,
        cachedKeys: cacheStatus.memoryKeysCount,
      },
      cron: {
        configured: hasCronSecret,
      },
      appUrl,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Cache Health Check
marketRouter.get('/cache/health', (req: Request, res: Response) => {
  res.json(cacheService.getStatus());
});

// Supabase Health Check
marketRouter.get('/supabase/health', async (req: Request, res: Response) => {
  const health = await supabaseService.checkHealth();
  res.json(health);
});

// Scheduled Background Cron Market Sync
// Validates CRON_SECRET if configured via Bearer token, x-cron-secret header, or ?secret= query parameter
marketRouter.all('/cron/market-sync', async (req: Request, res: Response) => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization;
    const providedSecret =
      (authHeader && authHeader.replace('Bearer ', '').trim()) ||
      req.headers['x-cron-secret'] ||
      req.query.secret;

    if (providedSecret !== cronSecret) {
      return res.status(401).json({ error: 'Unauthorized: Invalid CRON_SECRET' });
    }
  }

  // Refresh market quotes and broadcast update
  try {
    const keySymbols = ['NIFTY 50', 'BANK NIFTY', 'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'BHARTIARTL', 'SBIN', 'ITC'];
    const quotes = await activeMarketDataProvider.getQuotes(keySymbols);
    await cacheService.set('market:latest_quotes', quotes, 30);
    return res.json({
      status: 'ok',
      syncedInstrumentsCount: quotes.length,
      timestamp: new Date().toISOString(),
      cacheProvider: cacheService.getStatus().provider,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

