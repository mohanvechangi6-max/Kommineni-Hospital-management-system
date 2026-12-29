import pino from 'pino';
import { env } from './env.ts';

export const logger = pino({
  level: (process.env.NODE_ENV ?? env.NODE_ENV) === 'test' ? 'silent' : env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.refreshToken',
      '*.accessToken',
      '*.token',
      '*.clinicalNotes',
      '*.diagnosis',
      '*.prescription',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'kommineni-hospital-api',
    env: env.NODE_ENV,
  },
});
