import { Router } from 'express';
import { asyncHandler } from '../utils/errors.js';
import { buildPublicContent } from '../services/publicContent.js';

export function createPublicRouter(repo) {
  const router = Router();

  router.use((_req, res, next) => {
    // Content changes should show up immediately after an admin saves.
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.get(
    '/content',
    asyncHandler(async (_req, res) => {
      res.json(await buildPublicContent(repo));
    }),
  );

  router.get(
    '/specialists',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({ specialists: content.specialists, generated_at: content.generated_at });
    }),
  );

  router.get(
    '/branches',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({ branches: content.branches, generated_at: content.generated_at });
    }),
  );

  router.get(
    '/medicines',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({ medicines: content.medicines, generated_at: content.generated_at });
    }),
  );

  router.get(
    '/happy-patients',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({ happy_patients: content.happy_patients, generated_at: content.generated_at });
    }),
  );

  router.get(
    '/notifications',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({ notifications: content.notifications, generated_at: content.generated_at });
    }),
  );

  router.get(
    '/site-settings',
    asyncHandler(async (_req, res) => {
      const content = await buildPublicContent(repo);
      res.json({
        site_settings: content.site_settings,
        hero: content.hero,
        about: content.about,
        contact: content.contact,
        footer: content.footer,
        generated_at: content.generated_at,
      });
    }),
  );

  return router;
}
