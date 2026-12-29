import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny } from 'zod';
import { sendError } from '../utils/response.ts';

export function validateBody<T extends ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || '_root';
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Please review the highlighted fields and try again.',
        fields
      );
    }
    res.locals.validatedBody = result.data;
    next();
  };
}

export function validateQuery<T extends ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || '_root';
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid query parameters.', fields);
    }
    res.locals.validatedQuery = result.data;
    next();
  };
}
