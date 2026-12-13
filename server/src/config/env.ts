import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

// Load server/.env first (when running via npm --prefix server), then the repo root.
// Existing variables always win; dotenv does not override by default.
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });
dotenv.config({ path: path.resolve(moduleDir, '../../.env') });

function readInt(name: string, fallback: number, options: { min?: number; max?: number } = {}): number {
  const raw = process.env[name];
  if (!raw || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  if (options.min !== undefined && parsed < options.min) return fallback;
  if (options.max !== undefined && parsed > options.max) return fallback;
  return parsed;
}

function readBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (!raw) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw.trim().toLowerCase());
}

function readString(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw && raw.trim() !== '' ? raw.trim() : fallback;
}

const rawProvider = readString('AI_PROVIDER', 'rules').toLowerCase();
export type AiProviderName = 'rules' | 'openai' | 'anthropic';

const provider: AiProviderName =
  rawProvider === 'openai' || rawProvider === 'anthropic' ? rawProvider : 'rules';

const defaultBaseUrl =
  provider === 'anthropic'
    ? 'https://api.anthropic.com/v1'
    : provider === 'openai'
      ? 'https://api.openai.com/v1'
      : '';

const defaultModel =
  provider === 'anthropic'
    ? 'claude-sonnet-4-5'
    : provider === 'openai'
      ? 'gpt-4.1-mini'
      : 'briefready-rules-v1';

const apiKey = readString('AI_API_KEY', '');
const aiEnabled = provider !== 'rules';

// Vercel terminates TLS and forwards requests through its proxy, so the
// platform-provided VERCEL variable means the API should trust one hop.
const isVercel = Boolean(process.env.VERCEL);

export const env = {
  nodeEnv: readString('NODE_ENV', 'development'),
  isProduction: readString('NODE_ENV', 'development') === 'production',
  port: readInt('PORT', 4000, { min: 1, max: 65535 }),
  clientOrigins: readString('CLIENT_ORIGIN', 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  trustProxy: readBool('TRUST_PROXY', isVercel),
  maxInputChars: readInt('MAX_INPUT_CHARS', 50_000, { min: 500, max: 200_000 }),
  rateLimit: {
    windowMs: readInt('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000, { min: 1000 }),
    globalMax: readInt('GLOBAL_RATE_LIMIT', 120, { min: 1 }),
    analyzeMax: readInt('ANALYZE_RATE_LIMIT', 20, { min: 1 }),
  },
  ai: {
    provider,
    rawProvider,
    enabled: aiEnabled,
    configured: !aiEnabled || apiKey.length > 0,
    apiKey,
    model: readString('AI_MODEL', defaultModel),
    baseUrl: readString('AI_BASE_URL', defaultBaseUrl).replace(/\/+$/, ''),
    timeoutMs: readInt('AI_TIMEOUT_MS', 45_000, { min: 1000, max: 180_000 }),
    maxOutputTokens: readInt('AI_MAX_OUTPUT_TOKENS', 8192, { min: 256, max: 32_000 }),
    temperature: Number.parseFloat(readString('AI_TEMPERATURE', '0.2')),
    jsonMode: readBool('AI_JSON_MODE', true),
  },
  app: {
    name: 'BriefReady',
    version: '1.0.0',
  },
} as const;

export type Env = typeof env;
