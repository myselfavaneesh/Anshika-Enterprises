/// <reference types="jest" />
import cacheService from '../../src/core/cache/cacheService';
import { getCacheTagsForModel, invalidateCacheForModel } from '../../src/core/cache/cacheInvalidation';

describe('CacheService Hardening, Delayed-Update Prevention & Tag Invalidation', () => {
  it('prevents delayed updates by immediately invalidating dependent keys via O(1) tags', async () => {
    const tenant = 'tenant-invalidation-test';
    let dbVersion = 1;

    const first = await cacheService.getOrSet(
      tenant,
      'products:list:1',
      async () => ({ version: dbVersion, items: ['Inverter 1kVA'] }),
      { ttlSeconds: 300, tags: ['products'] }
    );
    expect(first.version).toBe(1);

    // Cached hit returns version 1 without hitting loader
    dbVersion = 2;
    const cachedHit = await cacheService.getOrSet(
      tenant,
      'products:list:1',
      async () => ({ version: dbVersion, items: ['Should Not Run'] }),
      { ttlSeconds: 300, tags: ['products'] }
    );
    expect(cachedHit.version).toBe(1);

    // Mutate a ProductUnit -> automatically invalidates 'products', 'dashboard', 'reports'
    await invalidateCacheForModel('ProductUnit', tenant);

    const afterMutation = await cacheService.getOrSet(
      tenant,
      'products:list:1',
      async () => ({ version: dbVersion, items: ['Inverter 1kVA', 'Battery 150Ah'] }),
      { ttlSeconds: 300, tags: ['products'] }
    );
    expect(afterMutation.version).toBe(2);
    expect(afterMutation.items).toHaveLength(2);
  });

  it('coalesces concurrent cache misses (singleflight stampede protection)', async () => {
    const tenant = 'tenant-singleflight';
    let loaderCalls = 0;

    const loader = async () => {
      loaderCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 25));
      return { totalSales: 50000 };
    };

    const results = await Promise.all([
      cacheService.getOrSet(tenant, 'dashboard:admin::', loader, { ttlSeconds: 60, tags: ['dashboard'] }),
      cacheService.getOrSet(tenant, 'dashboard:admin::', loader, { ttlSeconds: 60, tags: ['dashboard'] }),
      cacheService.getOrSet(tenant, 'dashboard:admin::', loader, { ttlSeconds: 60, tags: ['dashboard'] }),
    ]);

    expect(loaderCalls).toBe(1);
    expect(results).toHaveLength(3);
    results.forEach((r) => expect(r.totalSales).toBe(50000));
  });

  it('rejects stale write-back when a write invalidates tags mid-flight during a slow read', async () => {
    const tenant = 'tenant-race-guard';
    let dbValue = 'old-value';

    const slowReadPromise = cacheService.getOrSet(
      tenant,
      'reports:gst::',
      async () => {
        const snapshot = dbValue;
        await new Promise((resolve) => setTimeout(resolve, 40));
        return { value: snapshot };
      },
      { ttlSeconds: 120, tags: ['reports'] }
    );

    // While slow read is in flight, a sale is committed and invalidates 'reports'
    await new Promise((resolve) => setTimeout(resolve, 10));
    dbValue = 'new-value';
    await invalidateCacheForModel('Sale', tenant);

    await slowReadPromise;

    // Next read MUST NOT see stale 'old-value' cached by the slow in-flight read
    const nextRead = await cacheService.getOrSet(
      tenant,
      'reports:gst::',
      async () => ({ value: dbValue }),
      { ttlSeconds: 120, tags: ['reports'] }
    );
    expect(nextRead.value).toBe('new-value');
  });

  it('maps core business mutations to all dependent read-cache tags', () => {
    expect(getCacheTagsForModel('Sale')).toEqual(
      expect.arrayContaining(['dashboard', 'reports', 'products', 'parties'])
    );
    expect(getCacheTagsForModel('Purchase')).toEqual(
      expect.arrayContaining(['dashboard', 'reports', 'products', 'parties'])
    );
    expect(getCacheTagsForModel('Category')).toEqual(
      expect.arrayContaining(['categories', 'products', 'dashboard', 'reports'])
    );
    expect(getCacheTagsForModel('Customer')).toEqual(
      expect.arrayContaining(['parties', 'dashboard', 'reports'])
    );
    expect(getCacheTagsForModel('BusinessProfile')).toEqual(['profile']);
  });
});
