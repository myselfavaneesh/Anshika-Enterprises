import cron from 'node-cron';
import { registerJobQueue, dispatchJob, closeJobQueues } from './queue';
import { processSessionCleanupJob } from './workers/sessionCleanup.job';
import { logger } from '../logger/logger';

export const QUEUES = {
  SESSION_CLEANUP: 'session-cleanup',
} as const;

export function initJobs(): void {
  logger.info('[JobQueue] Initializing job queues and workers...');

  registerJobQueue(QUEUES.SESSION_CLEANUP, processSessionCleanupJob);

  cron.schedule('0 */6 * * *', async () => {
    logger.info('[Scheduler] Triggering session cleanup job...');
    await triggerSessionCleanup();
  });

  logger.info('[JobQueue] Job queues and schedulers successfully initialized.');
}

export async function triggerSessionCleanup(): Promise<void> {
  await dispatchJob(QUEUES.SESSION_CLEANUP, 'purge-expired-sessions', {});
}

export async function shutdownJobs(): Promise<void> {
  await closeJobQueues();
}

export * from './queue';
