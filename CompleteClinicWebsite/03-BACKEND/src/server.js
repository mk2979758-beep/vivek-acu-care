import { config, assertRuntimeConfig } from './config.js';
import { createRuntime } from './runtime.js';

try {
  assertRuntimeConfig(config);
  const { app } = createRuntime(config);
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`Vivek Clinic API listening on port ${config.port} (${config.dataMode} mode)`);
    if (config.isDemo) {
      console.log('Demo mode is for local testing only. Use DATA_MODE=supabase in production.');
    }
  });
} catch (error) {
  console.error(`[startup] ${error.message}`);
  process.exit(1);
}
