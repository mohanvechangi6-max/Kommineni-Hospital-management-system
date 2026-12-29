import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.ts';
import { logger } from './config/logger.ts';
import { isDatabaseReady } from './config/database.ts';
import { openApiSpec } from './config/openapi.ts';
import { requestIdMiddleware } from './middleware/requestId.ts';
import { nosqlSanitizeMiddleware } from './middleware/sanitize.ts';
import { errorHandler, notFoundApiHandler } from './middleware/errorHandler.ts';
import { createAdminRouter } from './routes/adminRoutes.ts';
import { createAppointmentRouter, createPaymentWebhookRouter } from './routes/appointmentRoutes.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createCareRouter } from './routes/careRoutes.ts';
import { createPublicRouter } from './routes/publicRoutes.ts';

export interface CreateAppOptions {
  contactRateLimitMax?: number;
  authRateLimitMax?: number;
  bookingRateLimitMax?: number;
}

export function createExpressApp(options?: CreateAppOptions) {
  const app = express();
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      // Bank pages opened by the payment window must be able to report back.
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      frameguard: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (env.corsOriginList.includes(origin)) {
          return callback(null, true);
        }
        if (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(compression());
  app.use('/api/v1/webhooks', createPaymentWebhookRouter());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(nosqlSanitizeMiddleware);

  app.use(
    pinoHttp({
      logger,
      serializers: {
        // Staff search by patient name and phone, so query strings stay out of the logs.
        req(req) {
          const { query: _query, ...rest } = req;
          return { ...rest, url: String(req.url).split('?')[0] };
        },
      },
      genReqId: (_req, res) => String(res.locals.requestId ?? ''),
      autoLogging: env.NODE_ENV !== 'test',
    })
  );

  app.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        uptimeSeconds: Math.floor(process.uptime()),
      },
    });
  });

  app.get('/ready', (_req, res) => {
    const dbReady = isDatabaseReady();
    if (!dbReady) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'DATABASE_NOT_READY',
          message: 'Database connection is not ready.',
        },
      });
    }
    return res.status(200).json({
      success: true,
      data: {
        status: 'ready',
        database: 'connected',
      },
    });
  });

  const runtimeEnv = process.env.NODE_ENV ?? env.NODE_ENV;
  if (runtimeEnv !== 'production') {
    app.get('/api/v1/openapi.json', (_req, res) => {
      res.status(200).json(openApiSpec);
    });
    app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  }

  app.use('/api/v1/auth', createAuthRouter({ rateLimitMax: options?.authRateLimitMax }));
  app.use('/api/v1/admin', createAdminRouter());
  app.use('/api/v1', createCareRouter({ rateLimitMax: options?.bookingRateLimitMax }));
  app.use('/api/v1', createAppointmentRouter({ rateLimitMax: options?.bookingRateLimitMax }));
  app.use('/api/v1', createPublicRouter({ contactRateLimitMax: options?.contactRateLimitMax }));
  app.use('/api', notFoundApiHandler);
  app.use(errorHandler);

  return app;
}
