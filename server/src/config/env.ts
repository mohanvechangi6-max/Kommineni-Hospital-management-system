import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// Render sets RENDER=true. The public site must never run in development mode there: the
// development server refuses requests for the onrender.com address.
if (process.env.RENDER === 'true') {
  process.env.NODE_ENV = 'production';
  process.env.APP_URL ||= process.env.RENDER_EXTERNAL_URL;
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_URL: z.string().url().optional().or(z.literal('')),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().optional().default(''),
  AUTO_SEED_DEMO: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  SMTP_HOST: z.string().optional().default(''),
  SMS_PROVIDER_API_KEY: z.string().optional().default(''),
  RAZORPAY_KEY_ID: z.string().trim().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().trim().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().trim().optional().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
});

export type AppEnv = z.infer<typeof envSchema> & {
  corsOriginList: string[];
  integrations: {
    emailConfigured: boolean;
    smsConfigured: boolean;
    paymentsConfigured: boolean;
    cloudinaryConfigured: boolean;
  };
};

export function parseEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;

  if (data.NODE_ENV === 'production' && !data.MONGODB_URI.trim()) {
    throw new Error(
      'Missing required environment variable MONGODB_URI when NODE_ENV=production. Provide a MongoDB replica set connection string.'
    );
  }

  const corsOriginList = data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (data.APP_URL && !corsOriginList.includes(data.APP_URL)) {
    corsOriginList.push(data.APP_URL);
  }

  return {
    ...data,
    corsOriginList,
    integrations: {
      emailConfigured: Boolean(data.SMTP_HOST.trim()),
      smsConfigured: Boolean(data.SMS_PROVIDER_API_KEY.trim()),
      paymentsConfigured: Boolean(data.RAZORPAY_KEY_ID && data.RAZORPAY_KEY_SECRET),
      cloudinaryConfigured: Boolean(data.CLOUDINARY_CLOUD_NAME.trim()),
    },
  };
}

export const env = parseEnv();
