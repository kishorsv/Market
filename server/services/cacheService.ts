// server/services/cacheService.ts
/**
 * Hybrid Cache Service: Upstash Redis (REST) + In-Memory Fallback
 * Works seamlessly with UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class CacheService {
  private memoryCache = new Map<string, CacheEntry<any>>();
  private restUrl: string | null = null;
  private restToken: string | null = null;

  constructor() {
    this.restUrl = process.env.UPSTASH_REDIS_REST_URL || null;
    this.restToken = process.env.UPSTASH_REDIS_REST_TOKEN || null;
  }

  public isUpstashConfigured(): boolean {
    return Boolean(this.restUrl && this.restToken);
  }

  public async get<T>(key: string): Promise<T | null> {
    // 1. If Upstash is configured, query Upstash Redis REST API
    if (this.isUpstashConfigured()) {
      try {
        const res = await fetch(`${this.restUrl}/get/${encodeURIComponent(key)}`, {
          headers: {
            Authorization: `Bearer ${this.restToken}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.result !== null && data.result !== undefined) {
            try {
              return typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
            } catch {
              return data.result as T;
            }
          }
        }
      } catch (err) {
        console.warn('[Cache] Upstash get warning, falling back to memory:', err);
      }
    }

    // 2. In-memory fallback
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  public async set<T>(key: string, value: T, ttlSeconds: number = 60): Promise<void> {
    // 1. In-memory store
    this.memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });

    // 2. If Upstash is configured, write to Redis with EX TTL
    if (this.isUpstashConfigured()) {
      try {
        const valStr = typeof value === 'string' ? value : JSON.stringify(value);
        await fetch(`${this.restUrl}/set/${encodeURIComponent(key)}/${encodeURIComponent(valStr)}?EX=${ttlSeconds}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.restToken}`,
          },
        });
      } catch (err) {
        console.warn('[Cache] Upstash set warning:', err);
      }
    }
  }

  public async del(key: string): Promise<void> {
    this.memoryCache.delete(key);
    if (this.isUpstashConfigured()) {
      try {
        await fetch(`${this.restUrl}/del/${encodeURIComponent(key)}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.restToken}`,
          },
        });
      } catch (err) {
        console.warn('[Cache] Upstash del warning:', err);
      }
    }
  }

  public getStatus() {
    return {
      provider: this.isUpstashConfigured() ? 'UPSTASH_REDIS' : 'IN_MEMORY',
      memoryKeysCount: this.memoryCache.size,
      upstashConnected: this.isUpstashConfigured(),
    };
  }
}

export const cacheService = new CacheService();
