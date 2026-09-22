// /lib/market-data/cache/index.ts

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class MarketDataCache {
  private memory = new Map<string, CacheEntry<any>>();
  private redisUrl?: string;
  private redisToken?: string;

  constructor() {
    this.redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    this.redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  }

  public async get<T>(key: string): Promise<T | null> {
    // 1. Check local memory
    const entry = this.memory.get(key);
    if (entry) {
      if (Date.now() < entry.expiresAt) {
        return entry.data as T;
      }
      this.memory.delete(key);
    }

    // 2. Check Upstash Redis if configured
    if (this.redisUrl && this.redisToken) {
      try {
        const res = await fetch(`${this.redisUrl}/get/${encodeURIComponent(key)}`, {
          headers: { Authorization: `Bearer ${this.redisToken}` },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.result) {
            const parsed = JSON.parse(json.result);
            // Cache locally for fast sub-millisecond lookups
            this.memory.set(key, { data: parsed, expiresAt: Date.now() + 5000 });
            return parsed as T;
          }
        }
      } catch {
        // Fallback silently if Redis network is slow or unreachable
      }
    }

    return null;
  }

  public async set<T>(key: string, data: T, ttlSeconds: number = 10): Promise<void> {
    this.memory.set(key, {
      data,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });

    if (this.redisUrl && this.redisToken) {
      try {
        fetch(`${this.redisUrl}/set/${encodeURIComponent(key)}/${encodeURIComponent(JSON.stringify(data))}?EX=${ttlSeconds}`, {
          headers: { Authorization: `Bearer ${this.redisToken}` },
        }).catch(() => {});
      } catch {
        // Non-blocking
      }
    }
  }

  public invalidate(prefix: string): void {
    for (const key of this.memory.keys()) {
      if (key.startsWith(prefix)) {
        this.memory.delete(key);
      }
    }
  }

  public size(): number {
    return this.memory.size;
  }
}

export const marketCache = new MarketDataCache();
