import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  const validIncoming =
    incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming) ? incoming : null;
  const id = validIncoming ?? crypto.randomUUID();
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}
