import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const DEV_ACCESS_SECRET = 'dev-access-secret-change-me-please';
export const DEV_REFRESH_SECRET = 'dev-refresh-secret-change-me-please';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/pandit_platform'),
  JWT_ACCESS_SECRET: z.string().min(16).default(DEV_ACCESS_SECRET),
  JWT_REFRESH_SECRET: z.string().min(16).default(DEV_REFRESH_SECRET),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@example.com'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123!'),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),
  RESEND_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default('Puja Services <no-reply@example.com>'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  WHATSAPP_PROVIDER: z.string().default('meta'),
  WHATSAPP_ACCESS_TOKEN: z.string().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(''),
  WHATSAPP_VERIFY_TOKEN: z.string().default(''),
  WHATSAPP_API_VERSION: z.string().default('v21.0'),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Never print secret values, only the offending keys.
  const keys = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
  throw new Error(`Invalid environment configuration: ${keys}`);
}

/**
 * Refuses to boot in production with development JWT secrets. Tested in
 * backend/tests/security.test.ts.
 */
export function assertSecureProductionEnv(config: {
  NODE_ENV: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
}): void {
  if (config.NODE_ENV !== 'production') return;
  const problems: string[] = [];
  if (config.JWT_ACCESS_SECRET === DEV_ACCESS_SECRET || config.JWT_ACCESS_SECRET.length < 32) {
    problems.push('JWT_ACCESS_SECRET must be a unique random value of at least 32 characters');
  }
  if (config.JWT_REFRESH_SECRET === DEV_REFRESH_SECRET || config.JWT_REFRESH_SECRET.length < 32) {
    problems.push('JWT_REFRESH_SECRET must be a unique random value of at least 32 characters');
  }
  if (config.JWT_ACCESS_SECRET === config.JWT_REFRESH_SECRET) {
    problems.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }
  if (problems.length > 0) {
    throw new Error(`Insecure production configuration: ${problems.join('; ')}`);
  }
}

assertSecureProductionEnv(parsed.data);

export const env: Env = parsed.data;

export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
