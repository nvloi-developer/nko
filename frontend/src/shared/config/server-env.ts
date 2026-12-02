import 'server-only';
import { z } from 'zod';

const serverSchema = z.object({
  API_INTERNAL_URL: z.string().url().default('http://127.0.0.1:4000'),
  REVALIDATE_SECRET: z.string().min(8),
});

export const serverEnv = serverSchema.parse({
  API_INTERNAL_URL: process.env.API_INTERNAL_URL,
  REVALIDATE_SECRET: process.env.REVALIDATE_SECRET,
});
