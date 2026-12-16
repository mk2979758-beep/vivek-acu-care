import { createClient } from '@supabase/supabase-js';
import { assertRuntimeConfig } from './config.js';
import { SupabaseRepository } from './repositories/supabaseRepo.js';
import { DemoRepository } from './repositories/demoRepo.js';
import { createDemoAuthService, createSupabaseAuthService } from './services/authService.js';
import { LocalStorage, SupabaseStorage } from './services/storage.js';
import { createApp } from './app.js';

export function createRuntime(cfg) {
  assertRuntimeConfig(cfg);

  if (cfg.isDemo) {
    const repo = new DemoRepository({ dataFile: cfg.demoDataFile });
    const authService = createDemoAuthService(cfg);
    const storage = new LocalStorage(cfg.uploadsDir, cfg.publicBaseUrl);
    const app = createApp({ config: cfg, repo, authService, storage });
    return { app, repo, authService, storage };
  }

  const adminClient = createClient(cfg.supabase.url, cfg.supabase.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const repo = new SupabaseRepository(adminClient);
  const authService = createSupabaseAuthService(cfg);
  const storage = new SupabaseStorage(adminClient, cfg.supabase.storageBucket);
  const app = createApp({ config: cfg, repo, authService, storage });
  return { app, repo, authService, storage };
}
