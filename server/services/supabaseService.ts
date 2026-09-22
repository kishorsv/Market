// server/services/supabaseService.ts
/**
 * Supabase Database & Auth Service
 * Supports NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY
 */

export interface SupabaseConfig {
  url: string | null;
  publishableKey: string | null;
  secretKey: string | null;
  isConfigured: boolean;
}

class SupabaseService {
  private url: string | null = null;
  private publishableKey: string | null = null;
  private secretKey: string | null = null;

  constructor() {
    this.url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || null;
    this.publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      null;
    this.secretKey =
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      null;
  }

  public getConfig(): SupabaseConfig {
    return {
      url: this.url,
      publishableKey: this.publishableKey,
      secretKey: this.secretKey,
      isConfigured: Boolean(this.url && (this.secretKey || this.publishableKey)),
    };
  }

  public async checkHealth(): Promise<{ status: 'connected' | 'unconfigured' | 'error'; message?: string }> {
    if (!this.url) {
      return { status: 'unconfigured', message: 'NEXT_PUBLIC_SUPABASE_URL is not set' };
    }

    const key = this.secretKey || this.publishableKey;
    if (!key) {
      return { status: 'unconfigured', message: 'Neither SUPABASE_SECRET_KEY nor NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is set' };
    }

    try {
      const response = await fetch(`${this.url}/rest/v1/`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });

      if (response.ok || response.status === 200 || response.status === 404) {
        return { status: 'connected' };
      }

      return { status: 'error', message: `Supabase returned HTTP ${response.status}` };
    } catch (err: any) {
      return { status: 'error', message: err.message || 'Failed to ping Supabase URL' };
    }
  }

  /**
   * Helper to perform PostgREST query on Supabase
   */
  public async queryTable<T = any>(tableName: string, options: { select?: string; limit?: number } = {}): Promise<T[] | null> {
    if (!this.url) return null;
    const key = this.secretKey || this.publishableKey;
    if (!key) return null;

    try {
      const select = options.select || '*';
      const limit = options.limit || 50;
      const res = await fetch(`${this.url}/rest/v1/${tableName}?select=${encodeURIComponent(select)}&limit=${limit}`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        return await res.json();
      }
      return null;
    } catch (err) {
      console.warn(`[Supabase] Query table ${tableName} error:`, err);
      return null;
    }
  }
}

export const supabaseService = new SupabaseService();
