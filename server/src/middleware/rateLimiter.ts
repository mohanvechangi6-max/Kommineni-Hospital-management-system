import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';

export function createContactRateLimiter(maxRequests = 10, windowMs = 15 * 60 * 1000) {
  return rateLimit({
    windowMs,
    max: maxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message:
            'Too many contact enquiries were sent from this connection. Please wait a few minutes before trying again.',
        },
      });
    },
  });
}

export function createAuthRateLimiter(
  maxRequests: number,
  options: { skipSuccessfulRequests?: boolean } = {}
) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: maxRequests,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many attempts. Please wait a few minutes before trying again.',
        },
      });
    },
  });
}
