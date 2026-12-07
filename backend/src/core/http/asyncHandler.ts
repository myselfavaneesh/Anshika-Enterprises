import { Request, Response, NextFunction } from 'express';
import { sendErrorResponse } from './errorHandler';

export type ControllerMethod = (
  req: any,
  res: Response,
  next?: NextFunction
) => Promise<any> | any;

/**
 * Wraps async Express controllers.
 * Safely works both inside Express pipelines (with `next`) and when invoked directly in unit tests (`controller(req, res)`).
 */
export function asyncHandler(fn: ControllerMethod) {
  return async (req: Request, res: Response, next?: NextFunction): Promise<void> => {
    try {
      await fn(req, res, next);
    } catch (error) {
      if (typeof next === 'function') {
        next(error);
      } else {
        sendErrorResponse(res, error, { method: req?.method, url: req?.originalUrl });
      }
    }
  };
}
