import 'dotenv/config';
import { z } from 'zod';

// Toute la configuration passe par ici : le serveur refuse de démarrer si une valeur manque ou est invalide.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4100),
  APP_URL: z.string().url(),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().optional().transform((v) => v || undefined),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères'),
  APP_ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, 'base64').length === 32, 'APP_ENCRYPTION_KEY doit faire 32 octets en base64'),
  PAYMENT_MODE: z.enum(['simulation', 'live']).default('simulation'),
  SIMULATOR_WEBHOOK_SECRET: z.string().min(16),
  ALLOW_TIME_TRAVEL: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  GEMINI_API_KEY: z.string().optional().transform((v) => v || undefined),
  WAVE_API_BASE: z.string().url().default('https://api.wave.com'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Configuration invalide :');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')} : ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
