import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { sendError } from '../utils/response.ts';

export function isAllowedOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin || env.corsOriginList.includes(origin)) return true;
  return URL.canParse(origin) && new URL(origin).host === host;
}

/** CSRF guard for cookie-authenticated routes: rejects state changes sent from other sites. */
export function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || isAllowedOrigin(req.headers.origin, req.headers.host)) return next();
  return sendError(res, 403, 'CROSS_ORIGIN_BLOCKED', 'This request came from another website.');
}
