import { db } from '../db/marketplaceDb.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'SELLER' | 'ADMIN';
  avatar?: string;
  phone?: string;
  address?: string;
  sellerId?: string;
}

export function registerUser(data: {
  email: string;
  password: string;
  name: string;
  role?: 'CUSTOMER' | 'SELLER';
  phone?: string;
  address?: string;
  storeName?: string;
}) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email.toLowerCase().trim());
  if (existing) {
    throw new Error('An account with this email address already exists.');
  }

  const userId = `usr_${crypto.randomBytes(8).toString('hex')}`;
  const now = new Date().toISOString();
  const passwordHash = bcrypt.hashSync(data.password, 10);
  const role = data.role === 'SELLER' ? 'SELLER' : 'CUSTOMER';

  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, phone, address, email_verified, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    userId,
    data.email.toLowerCase().trim(),
    passwordHash,
    data.name.trim(),
    role,
    data.phone || null,
    data.address || null,
    now,
    now
  );

  let sellerId: string | undefined;
  if (role === 'SELLER') {
    sellerId = `sel_${crypto.randomBytes(8).toString('hex')}`;
    const storeName = data.storeName || `${data.name}'s Store`;
    const storeSlug = storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + crypto.randomBytes(2).toString('hex');
    
    db.prepare(`
      INSERT INTO sellers (id, user_id, store_name, store_slug, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'APPROVED', ?)
    `).run(sellerId, userId, storeName, storeSlug, `Welcome to ${storeName}`, now);
  }

  const token = createSession(userId);
  return {
    user: {
      id: userId,
      email: data.email.toLowerCase().trim(),
      name: data.name.trim(),
      role,
      phone: data.phone,
      address: data.address,
      sellerId
    },
    token
  };
}

export function loginUser(email: string, password: string) {
  const user = db.prepare(`
    SELECT u.*, s.id as seller_id
    FROM users u
    LEFT JOIN sellers s ON s.user_id = u.id
    WHERE u.email = ?
  `).get(email.toLowerCase().trim()) as any;

  if (!user) {
    throw new Error('Invalid email or password.');
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    throw new Error('Invalid email or password.');
  }

  const token = createSession(user.id);
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      address: user.address,
      sellerId: user.seller_id
    },
    token
  };
}

export function createSession(userId: string): string {
  const sessionId = `ses_${crypto.randomBytes(16).toString('hex')}`;
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(); // 30 days
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO sessions (id, user_id, token, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(sessionId, userId, token, expiresAt, now);

  return token;
}

export function getUserByToken(token: string): UserSession | null {
  if (!token) return null;

  const row = db.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.avatar, u.phone, u.address, s.id as seller_id, sess.expires_at
    FROM sessions sess
    JOIN users u ON u.id = sess.user_id
    LEFT JOIN sellers s ON s.user_id = u.id
    WHERE sess.token = ?
  `).get(token) as any;

  if (!row) return null;

  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    avatar: row.avatar,
    phone: row.phone,
    address: row.address,
    sellerId: row.seller_id
  };
}

export function destroySession(token: string) {
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
}

export function updateUserProfile(userId: string, data: { name?: string; phone?: string; address?: string; avatar?: string }) {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) throw new Error('User not found');

  const updates: string[] = [];
  const params: any[] = [];

  if (data.name !== undefined) {
    updates.push('name = ?');
    params.push(data.name);
  }
  if (data.phone !== undefined) {
    updates.push('phone = ?');
    params.push(data.phone);
  }
  if (data.address !== undefined) {
    updates.push('address = ?');
    params.push(data.address);
  }
  if (data.avatar !== undefined) {
    updates.push('avatar = ?');
    params.push(data.avatar);
  }

  if (updates.length === 0) return;

  updates.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(userId);

  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
}

// Authentication middleware helper for Express
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : (req.cookies?.session_token || (req.query?.auth_token as string));

  if (token) {
    const session = getUserByToken(token);
    if (session) {
      (req as any).user = session;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!(req as any).user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

export function requireRole(allowedRoles: Array<'CUSTOMER' | 'SELLER' | 'ADMIN'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as UserSession | undefined;
    if (!user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: `Access forbidden: requires ${allowedRoles.join(' or ')} privileges.` });
    }
    next();
  };
}
