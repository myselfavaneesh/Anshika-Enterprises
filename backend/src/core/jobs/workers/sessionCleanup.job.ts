import prisma from '../../database/prisma';
import { logger } from '../../logger/logger';

export async function processSessionCleanupJob(): Promise<void> {
  logger.info('[Worker:SessionCleanup] Starting expired session cleanup...');

  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const result = await prisma.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: now } },
          { isActive: false, createdAt: { lt: sevenDaysAgo } },
        ],
      },
    });

    if (result.count > 0) {
      logger.info(`[Worker:SessionCleanup] Successfully cleaned up ${result.count} expired sessions.`);
    } else {
      logger.info('[Worker:SessionCleanup] No expired sessions found.');
    }
  } catch (error: any) {
    logger.error('[Worker:SessionCleanup] Error cleaning up expired sessions:', {
      error: error.message,
    });
    throw error;
  }
}
