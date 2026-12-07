import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../logger/logger';
import { AppError, translatePrismaError } from '../database/errors';

export interface ErrorPayload {
  error: string;
  code?: string;
  details?: unknown;
}

export function resolveErrorResponse(error: any): { statusCode: number; body: ErrorPayload } {
  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        error: 'Validation failed',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };
  }

  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    };
  }

  const dbError = translatePrismaError(error);
  if (dbError) {
    return {
      statusCode: dbError.statusCode,
      body: {
        error: dbError.message,
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      error: 'Internal Server Error',
    },
  };
}

export function sendErrorResponse(res: Response, error: any, context?: Record<string, unknown>): void {
  const { statusCode, body } = resolveErrorResponse(error);
  if (statusCode >= 500) {
    logger.error(error?.message || 'Unhandled server error', {
      ...context,
      code: error?.code,
      stack: error?.stack,
    });
  } else {
    logger.warn(error?.message || body.error, {
      ...context,
      statusCode,
      code: error?.code,
    });
  }
  res.status(statusCode).json(body);
}

export function globalErrorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  sendErrorResponse(res, err, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
  });
}
