import { z } from 'zod';

/** Env is validated once at boot — a missing variable stops the app with a clear message. */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_JWKS_URL: z.string().url().optional(),
  SUPABASE_JWT_SECRET: z.string().optional(),
  REVALIDATE_SECRET: z.string().min(8),
  /** Console logging for development. Unset → on in development, off in test/production. */
  LOG_HTTP: z.enum(['true', 'false']).optional(),
  LOG_SQL: z.enum(['true', 'false']).optional(),
});

export type AppEnv = Omit<z.infer<typeof envSchema>, 'LOG_HTTP' | 'LOG_SQL'> & { LOG_HTTP: boolean; LOG_SQL: boolean };

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables (see backend/.env.example):\n${issues}`);
  }
  const flag = (v: 'true' | 'false' | undefined) => (v ? v === 'true' : parsed.data.NODE_ENV === 'development');
  return { ...parsed.data, LOG_HTTP: flag(parsed.data.LOG_HTTP), LOG_SQL: flag(parsed.data.LOG_SQL) };
}

export const APP_ENV = Symbol('APP_ENV');
