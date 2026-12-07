import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError, z } from 'zod';

export type ValidationSource = 'body' | 'query' | 'params';

/**
 * Express middleware to validate request payload against a Zod schema.
 */
export const validate = (schema: ZodSchema, source: ValidationSource = 'body') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = await schema.parseAsync(req[source]);
      if (source === 'body') {
        req.body = parsed;
      } else {
        Object.assign(req[source] as Record<string, any>, parsed);
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: 'Validation failed',
          details: err.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }
      next(err);
    }
  };
};

export const UuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource identifier format'),
});
