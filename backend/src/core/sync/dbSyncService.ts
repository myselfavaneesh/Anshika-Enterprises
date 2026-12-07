import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { logger } from '../logger/logger';

type SyncStrategy = 'timestamp' | 'sequence' | 'session' | 'append_only' | 'child_items';

interface ModelSyncConfig {
  delegate: string;
  strategy: SyncStrategy;
  parentDelegate?: string;
  parentFkField?: string;
}

/**
 * Strict topological order (parents before children) for all 33 Prisma models.
 * Inserts/updates run forward (0..N-1); deletes run in reverse (N-1..0).
 */
const MODEL_SYNC_ORDER: ModelSyncConfig[] = [
  { delegate: 'user', strategy: 'timestamp' },
  { delegate: 'category', strategy: 'timestamp' },
  { delegate: 'customer', strategy: 'timestamp' },
  { delegate: 'supplier', strategy: 'timestamp' },
  { delegate: 'expenseCategory', strategy: 'timestamp' },
  { delegate: 'warehouse', strategy: 'timestamp' },
  { delegate: 'invoiceSequence', strategy: 'sequence' },
  { delegate: 'businessProfile', strategy: 'timestamp' },
  { delegate: 'payment', strategy: 'timestamp' },

  { delegate: 'session', strategy: 'session' },
  { delegate: 'loginHistory', strategy: 'append_only' },
  { delegate: 'product', strategy: 'timestamp' },
  { delegate: 'expense', strategy: 'timestamp' },
  { delegate: 'purchase', strategy: 'timestamp' },
  { delegate: 'purchaseOrder', strategy: 'timestamp' },
  { delegate: 'quotation', strategy: 'timestamp' },
  { delegate: 'sale', strategy: 'timestamp' },
  { delegate: 'stockTransfer', strategy: 'timestamp' },
  { delegate: 'inventoryAudit', strategy: 'timestamp' },

  { delegate: 'inventory', strategy: 'timestamp' },
  { delegate: 'inventoryTransaction', strategy: 'timestamp' },
  { delegate: 'purchaseItem', strategy: 'timestamp' },
  { delegate: 'purchaseOrderItem', strategy: 'child_items', parentDelegate: 'purchaseOrder', parentFkField: 'poId' },
  { delegate: 'quotationComboGroup', strategy: 'timestamp' },
  { delegate: 'quotationService', strategy: 'timestamp' },
  { delegate: 'saleComboGroup', strategy: 'timestamp' },
  { delegate: 'saleService', strategy: 'timestamp' },
  { delegate: 'salePayment', strategy: 'timestamp' },
  { delegate: 'inventoryAuditItem', strategy: 'child_items', parentDelegate: 'inventoryAudit', parentFkField: 'auditId' },

  { delegate: 'quotationItem', strategy: 'timestamp' },
  { delegate: 'saleItem', strategy: 'timestamp' },
  { delegate: 'productUnit', strategy: 'timestamp' },
  { delegate: 'stockTransferItem', strategy: 'child_items', parentDelegate: 'stockTransfer', parentFkField: 'transferId' },
];

const SYNC_STATE_PATH = path.join(__dirname, '../../../logs/.sync-state.json');
const DEBOUNCE_MS = 1500;
const PERIODIC_SYNC_MS = 60_000;

interface SyncState {
  lastSyncedAt: string | null;
  pendingDirtyModels: string[];
  pendingDeleteModels: string[];
}

let localClient: PrismaClient | null = null;
let remoteClient: PrismaClient | null = null;
let syncTimer: NodeJS.Timeout | null = null;
let periodicInterval: NodeJS.Timeout | null = null;
let isSyncing = false;
let rerunFullSync = false;
let lastError: string | null = null;

const dirtyModels = new Set<string>();
const deleteModels = new Set<string>();
let lastSyncedAt: Date | null = null;

export function isSyncEnabled(): boolean {
  const primary = process.env.DATABASE_URL?.trim();
  const secondary = process.env.SYNC_DATABASE_URL?.trim();
  if (!primary || !secondary || primary === secondary || process.env.NODE_ENV === 'test') {
    return false;
  }
  const isPrimaryLocal = /@(localhost|127\.0\.0\.1)(:|\/)/i.test(primary);
  return isPrimaryLocal || process.env.FORCE_DB_SYNC === 'true';
}

function loadSyncState(): void {
  try {
    if (!fs.existsSync(SYNC_STATE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(SYNC_STATE_PATH, 'utf8')) as SyncState;
    if (raw.lastSyncedAt) {
      const parsed = new Date(raw.lastSyncedAt);
      if (!Number.isNaN(parsed.getTime())) {
        lastSyncedAt = parsed;
      }
    }
    raw.pendingDirtyModels?.forEach((m) => dirtyModels.add(m));
    raw.pendingDeleteModels?.forEach((m) => deleteModels.add(m));
  } catch (err: any) {
    logger.warn('[DBSync] Could not load sync state file', { error: err.message });
  }
}

function saveSyncState(): void {
  try {
    const dir = path.dirname(SYNC_STATE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const payload: SyncState = {
      lastSyncedAt: lastSyncedAt ? lastSyncedAt.toISOString() : null,
      pendingDirtyModels: Array.from(dirtyModels),
      pendingDeleteModels: Array.from(deleteModels),
    };
    fs.writeFileSync(SYNC_STATE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  } catch (err: any) {
    logger.warn('[DBSync] Could not persist sync state', { error: err.message });
  }
}

function getClients(): { local: PrismaClient; remote: PrismaClient } {
  if (!localClient) {
    localClient = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
      log: [{ emit: 'event', level: 'error' }],
    });
  }
  if (!remoteClient) {
    remoteClient = new PrismaClient({
      datasources: { db: { url: process.env.SYNC_DATABASE_URL } },
      log: [{ emit: 'event', level: 'error' }],
    });
  }
  return { local: localClient, remote: remoteClient };
}

function toTimestamp(val: any): number {
  if (!val) return 0;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function normalizeDelegateName(modelName: string): string {
  return modelName.charAt(0).toLowerCase() + modelName.slice(1);
}

/**
 * Called by Prisma $extends hook after any mutating query succeeds on the primary DB.
 */
export function notifyDbMutation(modelName: string | undefined, operation: string): void {
  if (!isSyncEnabled()) return;

  if (modelName) {
    const delegate = normalizeDelegateName(modelName);
    dirtyModels.add(delegate);
    if (operation === 'delete' || operation === 'deleteMany') {
      deleteModels.add(delegate);
    }
  } else {
    // Raw SQL mutation: mark all models dirty
    MODEL_SYNC_ORDER.forEach((m) => dirtyModels.add(m.delegate));
  }

  saveSyncState();
  schedulePushSync();
}

function schedulePushSync(): void {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    void runSync('push');
  }, DEBOUNCE_MS);
  if (syncTimer.unref) syncTimer.unref();
}

async function deleteMissingRemoteRows(
  config: ModelSyncConfig,
  localMap: Map<string, any>,
  remoteRows: any[],
  remote: PrismaClient,
  baselineMs: number
): Promise<number> {
  const delegate = (remote as any)[config.delegate];
  const idsToDelete: string[] = [];

  for (const r of remoteRows) {
    if (localMap.has(r.id)) continue;
    const remoteCreatedMs = toTimestamp(r.createdAt);
    const remoteUpdatedMs = toTimestamp(r.updatedAt);
    // Only delete if this row already existed at or before the last sync (not newly created on Cloud)
    if (baselineMs === 0 || (remoteCreatedMs <= baselineMs && remoteUpdatedMs <= baselineMs)) {
      idsToDelete.push(r.id);
    }
  }

  if (idsToDelete.length === 0) return 0;

  await delegate.deleteMany({ where: { id: { in: idsToDelete } } });
  return idsToDelete.length;
}

async function syncTimestampModel(
  config: ModelSyncConfig,
  local: PrismaClient,
  remote: PrismaClient,
  mode: 'push' | 'bidirectional',
  baselineMs: number,
  parentWinners?: Map<string, 'local' | 'remote'>
): Promise<{ pushed: number; pulled: number; deleted: number }> {
  const localDelegate = (local as any)[config.delegate];
  const remoteDelegate = (remote as any)[config.delegate];

  const [localRows, remoteRows] = await Promise.all([
    localDelegate.findMany(),
    remoteDelegate.findMany(),
  ]);

  const localMap = new Map<string, any>(localRows.map((r: any) => [r.id, r]));
  const remoteMap = new Map<string, any>(remoteRows.map((r: any) => [r.id, r]));

  let pushed = 0;
  let pulled = 0;
  let deleted = 0;

  if (config.strategy === 'timestamp') {
    const toCreateRemote: any[] = [];
    const toUpdateRemote: any[] = [];
    const toCreateLocal: any[] = [];
    const toUpdateLocal: any[] = [];

    for (const l of localRows) {
      const r = remoteMap.get(l.id);
      if (!r) {
        toCreateRemote.push(l);
      } else {
        const lUpd = toTimestamp(l.updatedAt);
        const rUpd = toTimestamp(r.updatedAt);
        if (lUpd > rUpd + 5) {
          toUpdateRemote.push(l);
        } else if (mode === 'bidirectional' && rUpd > lUpd + 5) {
          toUpdateLocal.push(r);
        }
      }
    }

    if (mode === 'bidirectional') {
      for (const r of remoteRows) {
        if (!localMap.has(r.id)) {
          const rCreated = toTimestamp(r.createdAt);
          if (baselineMs === 0 || rCreated > baselineMs) {
            toCreateLocal.push(r);
          }
        }
      }
    }

    if (toCreateRemote.length > 0) {
      await remoteDelegate.createMany({ data: toCreateRemote, skipDuplicates: true });
      pushed += toCreateRemote.length;
    }
    for (const row of toUpdateRemote) {
      const { id: _id, ...updateData } = row;
      await remoteDelegate.update({ where: { id: row.id }, data: updateData });
      pushed += 1;
    }

    if (toCreateLocal.length > 0) {
      await localDelegate.createMany({ data: toCreateLocal, skipDuplicates: true });
      pulled += toCreateLocal.length;
    }
    for (const row of toUpdateLocal) {
      const { id: _id, ...updateData } = row;
      await localDelegate.update({ where: { id: row.id }, data: updateData });
      pulled += 1;
    }

    // Track winning side for child_items models
    if (parentWinners) {
      for (const l of localRows) {
        const r = remoteMap.get(l.id);
        if (!r || toTimestamp(l.updatedAt) >= toTimestamp(r.updatedAt)) {
          parentWinners.set(l.id, 'local');
        } else {
          parentWinners.set(l.id, 'remote');
        }
      }
      for (const r of remoteRows) {
        if (!localMap.has(r.id)) parentWinners.set(r.id, 'remote');
      }
    }
  } else if (config.strategy === 'sequence') {
    for (const l of localRows) {
      const r = remoteMap.get(l.id);
      if (!r) {
        await remoteDelegate.create({ data: l });
        pushed += 1;
      } else if (l.lastValue > r.lastValue) {
        await remoteDelegate.update({ where: { id: l.id }, data: { lastValue: l.lastValue } });
        pushed += 1;
      } else if (mode === 'bidirectional' && r.lastValue > l.lastValue) {
        await localDelegate.update({ where: { id: r.id }, data: { lastValue: r.lastValue } });
        pulled += 1;
      }
    }
    if (mode === 'bidirectional') {
      for (const r of remoteRows) {
        if (!localMap.has(r.id)) {
          await localDelegate.create({ data: r });
          pulled += 1;
        }
      }
    }
  } else if (config.strategy === 'session') {
    const toCreateRemote = localRows.filter((l: any) => !remoteMap.has(l.id));
    if (toCreateRemote.length > 0) {
      await remoteDelegate.createMany({ data: toCreateRemote, skipDuplicates: true });
      pushed += toCreateRemote.length;
    }
    for (const l of localRows) {
      const r = remoteMap.get(l.id);
      if (r && l.isActive !== r.isActive) {
        if (!l.isActive) {
          await remoteDelegate.update({ where: { id: l.id }, data: { isActive: false } });
          pushed += 1;
        } else if (mode === 'bidirectional' && !r.isActive) {
          await localDelegate.update({ where: { id: r.id }, data: { isActive: false } });
          pulled += 1;
        }
      }
    }
    if (mode === 'bidirectional') {
      const toCreateLocal = remoteRows.filter((r: any) => !localMap.has(r.id));
      if (toCreateLocal.length > 0) {
        await localDelegate.createMany({ data: toCreateLocal, skipDuplicates: true });
        pulled += toCreateLocal.length;
      }
    }
  } else if (config.strategy === 'append_only') {
    const toCreateRemote = localRows.filter((l: any) => !remoteMap.has(l.id));
    if (toCreateRemote.length > 0) {
      await remoteDelegate.createMany({ data: toCreateRemote, skipDuplicates: true });
      pushed += toCreateRemote.length;
    }
    if (mode === 'bidirectional') {
      const toCreateLocal = remoteRows.filter((r: any) => !localMap.has(r.id));
      if (toCreateLocal.length > 0) {
        await localDelegate.createMany({ data: toCreateLocal, skipDuplicates: true });
        pulled += toCreateLocal.length;
      }
    }
  } else if (config.strategy === 'child_items') {
    const fk = config.parentFkField!;
    const toCreateRemote = localRows.filter((l: any) => {
      if (remoteMap.has(l.id)) return false;
      return !parentWinners || parentWinners.get(l[fk]) !== 'remote';
    });
    if (toCreateRemote.length > 0) {
      await remoteDelegate.createMany({ data: toCreateRemote, skipDuplicates: true });
      pushed += toCreateRemote.length;
    }
    if (mode === 'bidirectional') {
      const toCreateLocal = remoteRows.filter((r: any) => {
        if (localMap.has(r.id)) return false;
        return !parentWinners || parentWinners.get(r[fk]) === 'remote';
      });
      if (toCreateLocal.length > 0) {
        await localDelegate.createMany({ data: toCreateLocal, skipDuplicates: true });
        pulled += toCreateLocal.length;
      }
    }
  }

  return { pushed, pulled, deleted };
}

export async function runSync(requestedMode: 'push' | 'bidirectional' = 'bidirectional'): Promise<{
  ok: boolean;
  pushed: number;
  pulled: number;
  deleted: number;
  error?: string;
}> {
  if (!isSyncEnabled()) {
    return { ok: true, pushed: 0, pulled: 0, deleted: 0 };
  }

  if (isSyncing) {
    if (requestedMode === 'bidirectional') rerunFullSync = true;
    return { ok: true, pushed: 0, pulled: 0, deleted: 0 };
  }

  isSyncing = true;
  const syncStartedAt = new Date();
  const baselineMs = lastSyncedAt ? lastSyncedAt.getTime() : 0;

  let totalPushed = 0;
  let totalPulled = 0;
  let totalDeleted = 0;

  // Snapshot dirty & delete sets for this pass
  const activeDeletes = new Set(deleteModels);
  const activeDirty = new Set(dirtyModels);

  // Use bidirectional if requested, or full push if dirtyModels is empty
  const mode: 'push' | 'bidirectional' =
    requestedMode === 'bidirectional' ? 'bidirectional' : 'push';

  try {
    const { local, remote } = getClients();

    // 1. Propagate local hard deletes in reverse FK order before inserts/updates
    if (activeDeletes.size > 0) {
      for (let i = MODEL_SYNC_ORDER.length - 1; i >= 0; i--) {
        const cfg = MODEL_SYNC_ORDER[i];
        if (!activeDeletes.has(cfg.delegate)) continue;
        const [localRows, remoteRows] = await Promise.all([
          (local as any)[cfg.delegate].findMany({ select: { id: true } }),
          (remote as any)[cfg.delegate].findMany(),
        ]);
        const localIds = new Map<string, any>(localRows.map((r: any) => [r.id, r]));
        const delCount = await deleteMissingRemoteRows(cfg, localIds, remoteRows, remote, baselineMs);
        totalDeleted += delCount;
      }
    }

    // 2. Sync inserts and updates in forward FK order
    const parentWinners = new Map<string, 'local' | 'remote'>();
    const modelsToProcess =
      mode === 'push' && activeDirty.size > 0
        ? MODEL_SYNC_ORDER.filter((m) => activeDirty.has(m.delegate) || m.strategy === 'child_items')
        : MODEL_SYNC_ORDER;

    for (const cfg of modelsToProcess) {
      const res = await syncTimestampModel(cfg, local, remote, mode, baselineMs, parentWinners);
      totalPushed += res.pushed;
      totalPulled += res.pulled;
      totalDeleted += res.deleted;
    }

    // Clear processed dirty/delete markers (preserve any added while sync was running)
    activeDirty.forEach((m) => dirtyModels.delete(m));
    activeDeletes.forEach((m) => deleteModels.delete(m));
    lastSyncedAt = syncStartedAt;
    lastError = null;
    saveSyncState();

    if (totalPushed > 0 || totalPulled > 0 || totalDeleted > 0) {
      logger.info('[DBSync] Synchronized Local <-> Neon', {
        mode,
        pushed: totalPushed,
        pulled: totalPulled,
        deleted: totalDeleted,
      });
    }

    return { ok: true, pushed: totalPushed, pulled: totalPulled, deleted: totalDeleted };
  } catch (err: any) {
    lastError = err.message;
    logger.warn('[DBSync] Sync paused (Neon unreachable or transient error); will retry automatically.', {
      error: err.message,
    });
    return { ok: false, pushed: totalPushed, pulled: totalPulled, deleted: totalDeleted, error: err.message };
  } finally {
    isSyncing = false;
    if (rerunFullSync || dirtyModels.size > 0) {
      const nextMode = rerunFullSync ? 'bidirectional' : 'push';
      rerunFullSync = false;
      if (nextMode === 'push' && dirtyModels.size > 0) {
        schedulePushSync();
      } else if (nextMode === 'bidirectional') {
        setTimeout(() => void runSync('bidirectional'), 500).unref?.();
      }
    }
  }
}

export function initDbSync(): void {
  if (!isSyncEnabled()) {
    logger.info('[DBSync] Dual-DB sync inactive (using primary DATABASE_URL only).');
    return;
  }

  loadSyncState();
  logger.info('[DBSync] Dual-DB sync enabled (Local primary -> Neon mirror + bidirectional catch-up).');

  // Non-blocking startup catch-up
  const bootTimer = setTimeout(() => {
    void runSync('bidirectional');
  }, 1000);
  if (bootTimer.unref) bootTimer.unref();

  // Periodic background catch-up every 60s
  periodicInterval = setInterval(() => {
    void runSync('bidirectional');
  }, PERIODIC_SYNC_MS);
  if (periodicInterval.unref) periodicInterval.unref();
}

export async function shutdownDbSync(): Promise<void> {
  if (syncTimer) clearTimeout(syncTimer);
  if (periodicInterval) clearInterval(periodicInterval);
  await Promise.allSettled([
    localClient?.$disconnect(),
    remoteClient?.$disconnect(),
  ]);
}

export function getDbSyncStatus() {
  return {
    enabled: isSyncEnabled(),
    mode: isSyncEnabled() ? 'local-primary-with-neon-sync' : 'single-db',
    isSyncing,
    lastSyncedAt: lastSyncedAt ? lastSyncedAt.toISOString() : null,
    lastError,
    pendingDirtyModels: Array.from(dirtyModels),
  };
}
