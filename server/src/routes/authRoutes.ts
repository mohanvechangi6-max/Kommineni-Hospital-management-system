import { Router } from 'express';
import * as authController from '../controllers/authController.ts';
import { createAuthRateLimiter } from '../middleware/rateLimiter.ts';
import { requireSameOrigin } from '../middleware/sameOrigin.ts';
import { validateBody } from '../middleware/validate.ts';
import { loginSchema, registerSchema } from '../validators/authValidators.ts';

export function createAuthRouter(options?: { rateLimitMax?: number }) {
  const router = Router();
  const max = options?.rateLimitMax ?? 20;

  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  router.use(requireSameOrigin);

  router.get('/me', authController.me);
  router.post(
    '/register',
    createAuthRateLimiter(max),
    validateBody(registerSchema),
    authController.register
  );
  router.post(
    '/login',
    // Only failed sign-ins count, so patients sharing hospital Wi-Fi are not locked out.
    createAuthRateLimiter(max, { skipSuccessfulRequests: true }),
    validateBody(loginSchema),
    authController.login
  );
  router.post('/logout', authController.logout);

  return router;
}
