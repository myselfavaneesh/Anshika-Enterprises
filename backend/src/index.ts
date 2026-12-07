import { env } from './core/config/env';
import prisma, { disconnectPrisma } from './core/database/prisma';
import cacheService from './core/cache/cacheService';
import { logger } from './core/logger/logger';
import { initJobs, shutdownJobs } from './core/jobs';
import { initBackupCron } from './core/jobs/backup';
import { initDbSync, shutdownDbSync } from './core/sync/dbSyncService';
import { createApp } from './app';

const app = createApp();

prisma
  .$connect()
  .then(() => {
    logger.info('Connected to PostgreSQL via Prisma');
  })
  .catch((err) => {
    logger.error('PostgreSQL connection error', { error: err.message, stack: err.stack });
  });

const server = app.listen(env.PORT, () => {
  logger.info(`Server is running on port ${env.PORT}`);
});

initBackupCron();
initJobs();
initDbSync();

const handleShutdown = async () => {
  logger.info('Shutting down gracefully...');
  server.close();
  await Promise.allSettled([
    shutdownDbSync(),
    shutdownJobs(),
    cacheService.disconnect(),
    disconnectPrisma(),
  ]);
  process.exit(0);
};

process.once('SIGINT', handleShutdown);
process.once('SIGTERM', handleShutdown);

export default app;
