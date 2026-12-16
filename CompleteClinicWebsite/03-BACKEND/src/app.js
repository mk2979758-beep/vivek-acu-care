import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { AppError, errorHandler, notFoundHandler } from './utils/errors.js';
import { createRequireAdmin } from './middleware/auth.js';
import { createUploadMiddleware } from './middleware/upload.js';
import { createPublicRouter } from './routes/public.js';
import { createAuthRouter } from './routes/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createMediaRouter } from './routes/media.js';

export function createApp({ config, repo, authService, storage }) {
  const app = express();
  const isTest = config.nodeEnv === 'test';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (config.corsOrigins.includes('*') || config.corsOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'This website origin is not allowed to call the API.'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
      maxAge: 86400,
      optionsSuccessStatus: 204,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      mode: config.dataMode,
      storage: config.isDemo ? 'local-demo' : 'supabase',
      time: new Date().toISOString(),
    });
  });

  if (config.isDemo) {
    app.use(
      '/uploads',
      express.static(config.uploadsDir, {
        fallthrough: true,
        index: false,
        maxAge: '1h',
        setHeaders(res) {
          res.setHeader('X-Content-Type-Options', 'nosniff');
        },
      }),
    );
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 900,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    message: { error: { message: 'Too many requests. Please try again in a few minutes.' } },
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: () => isTest,
    message: { error: { message: 'Too many sign-in attempts. Please try again in 15 minutes.' } },
  });

  app.use('/api', apiLimiter);

  const requireAdmin = createRequireAdmin(authService);
  const upload = createUploadMiddleware(config);

  app.use('/api/public', createPublicRouter(repo));
  app.use('/api/admin/auth', createAuthRouter(authService, loginLimiter));
  app.use('/api/admin/media', requireAdmin, createMediaRouter({ repo, storage, config, upload }));
  app.use('/api/admin', requireAdmin, createAdminRouter(repo));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
