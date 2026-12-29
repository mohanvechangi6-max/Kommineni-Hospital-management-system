import type { NextFunction, Request, Response } from 'express';
import { roleManagesHospitalWide, type Permission, type Role } from '../config/permissions.ts';
import { getSessionUser } from '../services/authService.ts';
import { sendError } from '../utils/response.ts';

export const SESSION_COOKIE = 'kh_session';

export function readSessionToken(req: Request): string | null {
  return tokenFromCookieHeader(req.headers.cookie);
}

export function tokenFromCookieHeader(header: string | undefined): string | null {
  for (const part of (header ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === SESSION_COOKIE && value) return value;
  }
  return null;
}

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getSessionUser(readSessionToken(req));
    if (!user) return sendError(res, 401, 'SIGN_IN_REQUIRED', 'Please sign in to continue.');
    res.locals.user = user;
    res.setHeader('Cache-Control', 'no-store');
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(role: Role) {
  return (_req: Request, res: Response, next: NextFunction) =>
    res.locals.user.role === role
      ? next()
      : sendError(res, 403, 'FORBIDDEN', 'You do not have access to this area.');
}

/** For screens that show every patient's or the whole site's data. Use after requireUser. */
export function requireHospitalWide(permission: Permission) {
  return (_req: Request, res: Response, next: NextFunction) =>
    roleManagesHospitalWide(res.locals.user.role, permission)
      ? next()
      : sendError(res, 403, 'FORBIDDEN', 'You do not have access to this area.');
}
