import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { readSessionToken, SESSION_COOKIE } from '../middleware/auth.ts';
import { disconnectUser } from '../realtime.ts';
import * as authService from '../services/authService.ts';
import { sendSuccess } from '../utils/response.ts';
import type { LoginInput, RegisterInput } from '../validators/authValidators.ts';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: authService.SESSION_TTL_MS });
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, token } = await authService.registerPatient(
      res.locals.validatedBody as RegisterInput
    );
    const userId = await authService.endSession(readSessionToken(req));
    if (userId) disconnectUser(userId);
    setSessionCookie(res, token);
    return sendSuccess(res, { user }, {}, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, token } = await authService.login(res.locals.validatedBody as LoginInput);
    const userId = await authService.endSession(readSessionToken(req));
    if (userId) disconnectUser(userId);
    setSessionCookie(res, token);
    return sendSuccess(res, { user });
  } catch (err) {
    return next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, { user: await authService.getSessionUser(readSessionToken(req)) });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = await authService.endSession(readSessionToken(req));
    if (userId) disconnectUser(userId);
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    return sendSuccess(res, { user: null });
  } catch (err) {
    return next(err);
  }
}
