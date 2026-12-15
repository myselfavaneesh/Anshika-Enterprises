import IORedis from 'ioredis';
import { logger } from '../logger/logger';

interface CacheEntry<T = any> {
  value: T;
  expiresAt: number;
  tagVersions?: Record<string, string>;
}

export interface CacheGetOrSetOptions {
  ttlSeconds?: number;
  l1TtlSeconds?: number;
  tags?: string[];
}

const MAX_MEMORY_ENTRIES = 1000;
const DEFAULT_L1_MAX_TTL_SECONDS = 15;
const REDIS_CONNECT_TIMEOUT_MS = 2500;
const REDIS_COMMAND_TIMEOUT_MS = 1200;
const CIRCUIT_BREAKER_COOLDOWN_MS = 30_000;

function resolveCacheScope(): string {
  if (process.env.CACHE_NAMESPACE?.trim()) {
    return process.env.CACHE_NAMESPACE.trim();
  }
  const dbUrl = process.env.DATABASE_URL || '';
  return /@(localhost|127\.0\.0\.1)(:|\/)/i.test(dbUrl) ? 'local' : 'cloud';
}

class CacheService {
  private redis: IORedis | null = null;
  private isRedisReady = false;
  private circuitOpenUntil = 0;
  private readonly scope: string;
  private memoryCache: Map<string, CacheEntry> = new Map();
  private localTagVersions: Map<string, string> = new Map();
  private inFlightLoads: Map<string, Promise<any>> = new Map();

  private stats = {
    l1Hits: 0,
    l2Hits: 0,
    misses: 0,
    invalidations: 0,
    errors: 0,
  };

  constructor() {
    this.scope = resolveCacheScope();
    const redisUrl = process.env.REDIS_URL?.trim();
    if (redisUrl && process.env.NODE_ENV !== 'test') {
      try {
        this.redis = new IORedis(redisUrl, {
          lazyConnect: true,
          connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
          commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
          maxRetriesPerRequest: 1,
          enableOfflineQueue: false,
          retryStrategy(times) {
            if (times > 3) return null;
            return Math.min(times * 1000, 3000);
          },
        });

        this.redis.on('ready', () => {
          this.isRedisReady = true;
          this.circuitOpenUntil = 0;
          logger.info('[CacheService] Connected to Redis for frequent-read caching.', {
            scope: this.scope,
          });
        });

        this.redis.on('close', () => {
          this.isRedisReady = false;
        });

        this.redis.on('error', (err) => {
          this.tripCircuitBreaker(err);
        });

        this.redis.connect().catch((err) => {
          this.tripCircuitBreaker(err);
        });
      } catch (err: any) {
        this.tripCircuitBreaker(err);
      }
    }
  }

  private tripCircuitBreaker(err?: any): void {
    this.isRedisReady = false;
    this.stats.errors += 1;
    const now = Date.now();
    if (now >= this.circuitOpenUntil) {
      logger.warn('[CacheService] Redis unavailable; using L1 memory + DB fallback.', {
        error: err?.message || 'Redis connection/command failed',
        cooldownMs: CIRCUIT_BREAKER_COOLDOWN_MS,
      });
    }
    this.circuitOpenUntil = now + CIRCUIT_BREAKER_COOLDOWN_MS;
  }

  private canUseRedis(): boolean {
    return Boolean(this.redis && this.isRedisReady && Date.now() >= this.circuitOpenUntil);
  }

  private buildKey(tenantId: string, key: string): string {
    const sanitizedTenant = tenantId || 'default-tenant';
    return `md:${this.scope}:cache:${sanitizedTenant}:${key}`;
  }

  private buildVersionKey(tenantId: string, tag: string): string {
    const sanitizedTenant = tenantId || 'default-tenant';
    return `md:${this.scope}:ver:${sanitizedTenant}:${tag}`;
  }

  private pruneMemoryCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now > entry.expiresAt) {
        this.memoryCache.delete(key);
      }
    }
    while (this.memoryCache.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = this.memoryCache.keys().next().value;
      if (!oldestKey) break;
      this.memoryCache.delete(oldestKey);
    }
  }

  private setMemory(
    fullKey: string,
    value: any,
    ttlSeconds: number,
    tagVersions?: Record<string, string>
  ): void {
    if (this.memoryCache.size >= MAX_MEMORY_ENTRIES) {
      this.pruneMemoryCache();
    }
    this.memoryCache.set(fullKey, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
      tagVersions,
    });
  }

  private getMemory<T>(
    fullKey: string,
    tenantId: string,
    tags?: string[]
  ): T | null {
    const mem = this.memoryCache.get(fullKey);
    if (!mem) return null;

    if (Date.now() > mem.expiresAt) {
      this.memoryCache.delete(fullKey);
      return null;
    }

    if (tags && tags.length > 0 && mem.tagVersions) {
      for (const tag of tags) {
        const localVer = this.localTagVersions.get(this.buildVersionKey(tenantId, tag)) || '0';
        if (mem.tagVersions[tag] !== localVer) {
          this.memoryCache.delete(fullKey);
          return null;
        }
      }
    }

    return mem.value as T;
  }

  async get<T>(tenantId: string, key: string): Promise<T | null> {
    const fullKey = this.buildKey(tenantId, key);

    const memVal = this.getMemory<T>(fullKey, tenantId);
    if (memVal !== null) {
      return memVal;
    }

    if (this.canUseRedis()) {
      try {
        const raw = await this.redis!.get(fullKey);
        if (raw) {
          const parsed = JSON.parse(raw) as T;
          this.setMemory(fullKey, parsed, DEFAULT_L1_MAX_TTL_SECONDS);
          return parsed;
        }
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }

    return null;
  }

  async set<T>(tenantId: string, key: string, value: T, ttlSeconds: number = 300): Promise<void> {
    const fullKey = this.buildKey(tenantId, key);
    const l1Ttl = Math.min(ttlSeconds, DEFAULT_L1_MAX_TTL_SECONDS);
    this.setMemory(fullKey, value, l1Ttl);

    if (this.canUseRedis()) {
      try {
        await this.redis!.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds);
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }
  }

  /**
   * Read-through cache with L1 memory + L2 Redis, singleflight stampede coalescing,
   * and O(1) tag-version checks to prevent delayed updates.
   */
  async getOrSet<T>(
    tenantId: string,
    key: string,
    loader: () => Promise<T>,
    options: CacheGetOrSetOptions = {}
  ): Promise<T> {
    const ttlSeconds = options.ttlSeconds ?? 120;
    const l1Ttl = options.l1TtlSeconds ?? Math.min(ttlSeconds, DEFAULT_L1_MAX_TTL_SECONDS);
    const tags = options.tags ?? [];
    const fullKey = this.buildKey(tenantId, key);

    // 1. Fast L1 hit
    const l1Val = this.getMemory<T>(fullKey, tenantId, tags);
    if (l1Val !== null) {
      this.stats.l1Hits += 1;
      return l1Val;
    }

    // 2. L2 Redis check (single MGET round-trip for data + tag versions)
    let redisTagVersions: Record<string, string> | undefined;
    if (this.canUseRedis()) {
      try {
        const verKeys = tags.map((t) => this.buildVersionKey(tenantId, t));
        const values = await this.redis!.mget(fullKey, ...verKeys);
        const rawPayload = values[0];

        redisTagVersions = {};
        for (let i = 0; i < tags.length; i++) {
          const ver = values[i + 1] || '0';
          redisTagVersions[tags[i]] = ver;
          this.localTagVersions.set(verKeys[i], ver);
        }

        if (rawPayload) {
          const envelope = JSON.parse(rawPayload) as { v?: Record<string, string>; d: T } | T;
          const isVersionedEnvelope =
            envelope && typeof envelope === 'object' && 'd' in (envelope as Record<string, any>);

          if (isVersionedEnvelope) {
            const envObj = envelope as { v?: Record<string, string>; d: T };
            const versionsMatch = tags.every(
              (t) => (envObj.v?.[t] || '0') === (redisTagVersions?.[t] || '0')
            );
            if (versionsMatch) {
              this.stats.l2Hits += 1;
              this.setMemory(fullKey, envObj.d, l1Ttl, redisTagVersions);
              return envObj.d;
            }
          } else {
            this.stats.l2Hits += 1;
            this.setMemory(fullKey, envelope as T, l1Ttl, redisTagVersions);
            return envelope as T;
          }
        }
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }

    // 3. Singleflight stampede coalescing
    const existingFlight = this.inFlightLoads.get(fullKey);
    if (existingFlight) {
      return existingFlight as Promise<T>;
    }

    this.stats.misses += 1;
    const preLoadTagVersions: Record<string, string> = {};
    for (const tag of tags) {
      const vKey = this.buildVersionKey(tenantId, tag);
      preLoadTagVersions[tag] = redisTagVersions?.[tag] ?? this.localTagVersions.get(vKey) ?? '0';
    }

    const loadPromise = (async () => {
      try {
        const freshData = await loader();
        this.setMemory(fullKey, freshData, l1Ttl, preLoadTagVersions);

        if (this.canUseRedis()) {
          const envelope = JSON.stringify({ v: preLoadTagVersions, d: freshData });
          this.redis!.set(fullKey, envelope, 'EX', ttlSeconds).catch((err) => {
            this.tripCircuitBreaker(err);
          });
        }

        return freshData;
      } finally {
        this.inFlightLoads.delete(fullKey);
      }
    })();

    this.inFlightLoads.set(fullKey, loadPromise);
    return loadPromise;
  }

  /**
   * O(1) pipelined tag invalidation (no blocking KEYS/SCAN required).
   */
  async invalidateTags(tenantId: string, tags: string[]): Promise<void> {
    if (tags.length === 0) return;
    const uniqueTags = Array.from(new Set(tags));
    this.stats.invalidations += uniqueTags.length;

    // 1. Immediately invalidate L1 memory entries & bump local tag versions
    for (const tag of uniqueTags) {
      const vKey = this.buildVersionKey(tenantId, tag);
      const nextLocal = String(Number(this.localTagVersions.get(vKey) || '0') + 1);
      this.localTagVersions.set(vKey, nextLocal);

      const prefix = this.buildKey(tenantId, tag);
      for (const k of this.memoryCache.keys()) {
        if (k.startsWith(prefix)) {
          this.memoryCache.delete(k);
        }
      }
    }

    // 2. Atomically bump Redis tag versions in 1 pipelined round-trip
    if (this.canUseRedis()) {
      try {
        const pipeline = this.redis!.pipeline();
        const verKeys = uniqueTags.map((t) => this.buildVersionKey(tenantId, t));
        for (const vKey of verKeys) {
          pipeline.incr(vKey);
          pipeline.expire(vKey, 86400 * 7);
        }
        const results = await pipeline.exec();
        if (results) {
          for (let i = 0; i < verKeys.length; i++) {
            const incrResult = results[i * 2];
            if (incrResult && !incrResult[0] && incrResult[1] !== undefined) {
              this.localTagVersions.set(verKeys[i], String(incrResult[1]));
            }
          }
        }
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }
  }

  async del(tenantId: string, key: string): Promise<void> {
    const fullKey = this.buildKey(tenantId, key);
    this.memoryCache.delete(fullKey);

    if (this.canUseRedis()) {
      try {
        await this.redis!.unlink(fullKey);
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }
  }

  /**
   * Non-blocking Redis SCAN + UNLINK + tag bump when applicable.
   */
  async delPattern(tenantId: string, pattern: string): Promise<void> {
    const cleaned = pattern.replace(/\*/g, '');
    const prefix = this.buildKey(tenantId, cleaned);

    for (const k of this.memoryCache.keys()) {
      if (k.startsWith(prefix)) {
        this.memoryCache.delete(k);
      }
    }

    // Also bump matching tag version in O(1)
    if (cleaned) {
      const normalizedTag = cleaned.replace(/:+$/, '');
      if (normalizedTag) {
        await this.invalidateTags(tenantId, [normalizedTag]);
      }
    }

    if (this.canUseRedis()) {
      try {
        const keysToDelete: string[] = [];
        const stream = this.redis!.scanStream({ match: `${prefix}*`, count: 100 });
        for await (const batch of stream) {
          if (Array.isArray(batch) && batch.length > 0) {
            keysToDelete.push(...batch);
          }
        }
        for (let i = 0; i < keysToDelete.length; i += 100) {
          await this.redis!.unlink(...keysToDelete.slice(i, i + 100));
        }
      } catch (err) {
        this.tripCircuitBreaker(err);
      }
    }
  }

  getStatus() {
    return {
      redisConfigured: Boolean(process.env.REDIS_URL?.trim()),
      redisReady: this.isRedisReady,
      circuitOpen: Date.now() < this.circuitOpenUntil,
      scope: this.scope,
      l1Entries: this.memoryCache.size,
      stats: { ...this.stats },
    };
  }

  async disconnect(): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        // Ignore
      }
    }
  }
}

export const cacheService = new CacheService();
export default cacheService;
