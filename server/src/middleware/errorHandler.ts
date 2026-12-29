import type { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger.ts';
import { env } from '../config/env.ts';
import { sendError } from '../utils/response.ts';

export class AppError extends Error {
  statusCode: number;
  code: string;
  fields?: Record<string, string>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    fields?: Record<string, string>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
  }
}

export function notFoundApiHandler(_req: Request, res: Response) {
  return sendError(res, 404, 'NOT_FOUND', 'The requested API endpoint does not exist.');
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.fields);
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return sendError(res, 400, 'INVALID_JSON', 'Request body contains malformed JSON.');
  }

  logger.error(
    {
      requestId: res.locals.requestId,
      err: err instanceof Error ? { name: err.name, message: err.message } : 'Unknown error',
    },
    'Unhandled API error'
  );

  return sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred. Please try again later.'
      : err instanceof Error
        ? err.message
        : 'An unexpected server error occurred.'
  );
}
