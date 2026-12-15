import { AsyncLocalStorage } from 'async_hooks';
import { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { logger } from '../logger/logger';
import { isRetryableDbError } from './errors';
import { invalidateCacheForModel, invalidateCacheForModels } from '../cache/cacheInvalidation';

// Note: dbSyncService uses notifyDbMutation
import { notifyDbMutation } from '../sync/dbSyncService';

const txDirtyModelsStorage = new AsyncLocalStorage<Set<string>>();

const basePrisma = new PrismaClient({
  log: env.IS_PRODUCTION
    ? [{ emit: 'event', level: 'error' }]
    : [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
});

if (!env.IS_PRODUCTION) {
  basePrisma.$on('query', (e) => {
    if (e.duration >= env.SLOW_QUERY_THRESHOLD_MS) {
      logger.warn(`Slow Prisma Query (${e.duration}ms): ${e.query}`, {
        duration: `${e.duration}ms`,
      });
    } else {
      logger.debug(`Prisma Query: ${e.query}`, { duration: `${e.duration}ms` });
    }
  });

  basePrisma.$on('info', (e) => {
    logger.info(`Prisma Info: ${e.message}`);
  });

  basePrisma.$on('warn', (e) => {
    logger.warn(`Prisma Warn: ${e.message}`);
  });
}

basePrisma.$on('error', (e) => {
  logger.error(`Prisma Error: ${e.message}`, { target: e.target });
});

const MUTATION_OPERATIONS = new Set([
  'create',
  'createMany',
  'update',
  'updateMany',
  'upsert',
  'delete',
  'deleteMany',
]);

export const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const result = await query(args);
        if (MUTATION_OPERATIONS.has(operation)) {
          notifyDbMutation(model, operation);
          const txDirtyModels = txDirtyModelsStorage.getStore();
          if (txDirtyModels) {
            if (model) txDirtyModels.add(model);
          } else {
            await invalidateCacheForModel(model);
          }
        }
        return result;
      },
    },
  },
});

export type ExtendedPrismaClient = typeof prisma;
export type PrismaTransactionClient = Prisma.TransactionClient | any;

export interface TransactionOptions {
  maxWait?: number;
  timeout?: number;
  maxRetries?: number;
  shouldRetry?: (error: any) => boolean;
}

/**
 * Executes an interactive Prisma transaction with automatic retry on transient
 * serialization/deadlock conflicts (P2034 / 40001 / 40P01) or custom retryable errors.
 */
export async function withTransaction<T>(
  fn: (tx: PrismaTransactionClient) => Promise<T>,
  options: TransactionOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const maxWait = options.maxWait ?? 15000;
  const timeout = options.timeout ?? 30000;

  let attempt = 0;
  while (true) {
    attempt++;
    const txDirtyModels = new Set<string>();
    try {
      const txResult = await txDirtyModelsStorage.run(txDirtyModels, async () => {
        return prisma.$transaction(async (tx) => fn(tx), {
          maxWait,
          timeout,
        });
      });
      if (txDirtyModels.size > 0) {
        await invalidateCacheForModels(txDirtyModels);
      }
      return txResult;
    } catch (error: any) {
      const canRetry =
        attempt < maxRetries &&
        (isRetryableDbError(error) || Boolean(options.shouldRetry?.(error)));

      if (!canRetry) {
        throw error;
      }

      const backoffMs = Math.min(50 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 40), 400);
      logger.warn('Retrying Prisma transaction after transient conflict', {
        attempt,
        maxRetries,
        code: error?.code,
        backoffMs,
      });
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
}

export async function disconnectPrisma(): Promise<void> {
  await basePrisma.$disconnect();
}

export default prisma;
