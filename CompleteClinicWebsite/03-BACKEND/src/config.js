import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseOrigins(value, fallback) {
  const raw = value && value.trim() ? value : fallback.join(',');
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const port = parsePositiveNumber(process.env.PORT, 5000);
const dataMode = (process.env.DATA_MODE || 'supabase').trim().toLowerCase();

export const config = {
  rootDir,
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  dataMode,
  isDemo: dataMode === 'demo',
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS, [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ]),
  supabase: {
    url: (process.env.SUPABASE_URL || '').trim(),
    anonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
    serviceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    storageBucket: (process.env.SUPABASE_STORAGE_BUCKET || 'clinic-media').trim(),
  },
  upload: {
    maxImageMb: parsePositiveNumber(process.env.MAX_IMAGE_MB, 10),
    maxVideoMb: parsePositiveNumber(process.env.MAX_VIDEO_MB, 50),
  },
  uploadsDir: process.env.UPLOAD_DIR
    ? path.resolve(rootDir, process.env.UPLOAD_DIR)
    : path.join(rootDir, 'uploads'),
  demoDataFile: process.env.DEMO_DATA_FILE
    ? path.resolve(rootDir, process.env.DEMO_DATA_FILE)
    : path.join(rootDir, '.demo-data', 'store.json'),
  demoAdmin: {
    email: (process.env.DEMO_ADMIN_EMAIL || '').trim().toLowerCase(),
    password: process.env.DEMO_ADMIN_PASSWORD || '',
    secret: process.env.DEMO_AUTH_SECRET || '',
  },
};

export function assertRuntimeConfig(cfg = config) {
  if (cfg.dataMode !== 'demo' && cfg.dataMode !== 'supabase') {
    throw new Error('DATA_MODE must be either "supabase" or "demo".');
  }

  if (cfg.isDemo) {
    const missing = [];
    if (!cfg.demoAdmin.email) missing.push('DEMO_ADMIN_EMAIL');
    if (!cfg.demoAdmin.password) missing.push('DEMO_ADMIN_PASSWORD');
    if (!cfg.demoAdmin.secret || cfg.demoAdmin.secret.length < 24) {
      missing.push('DEMO_AUTH_SECRET (at least 24 characters)');
    }
    if (missing.length) {
      throw new Error(`Demo mode is missing required settings: ${missing.join(', ')}`);
    }
    return;
  }

  const missing = [];
  if (!cfg.supabase.url) missing.push('SUPABASE_URL');
  if (!cfg.supabase.anonKey) missing.push('SUPABASE_ANON_KEY');
  if (!cfg.supabase.serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (missing.length) {
    throw new Error(`Supabase mode is missing required settings: ${missing.join(', ')}`);
  }
}
