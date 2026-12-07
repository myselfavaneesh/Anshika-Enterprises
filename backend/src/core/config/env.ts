import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const candidateEnvPaths = [
  path.resolve(__dirname, '../../../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend/.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`FATAL: ${name} environment variable is not set. Refusing to start.`);
    process.exit(1);
  }
  return value;
}

const JWT_SECRET: string = requireEnv('JWT_SECRET');
if (JWT_SECRET === 'fallback_secret') {
  console.warn('WARNING: JWT_SECRET is using the default fallback value. Consider setting a strong secret in production.');
}

const DATABASE_URL: string = requireEnv('DATABASE_URL');

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
  IS_TEST: process.env.NODE_ENV === 'test',
  PORT: Number(process.env.PORT || 5000),
  JWT_SECRET,
  DATABASE_URL,
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  REDIS_URL: process.env.REDIS_URL || '',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || 'meri-dukan-default-secure-aes-encryption-key-32b',
  SLOW_QUERY_THRESHOLD_MS: Number(process.env.SLOW_QUERY_THRESHOLD_MS || 200),
} as const;

export { JWT_SECRET, DATABASE_URL };
