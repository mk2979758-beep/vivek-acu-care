import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  aboutSchema,
  branchSchema,
  contactSchema,
  footerSchema,
  happyPatientSchema,
  heroSchema,
  medicineSchema,
  notificationSchema,
  reorderSchema,
  siteSettingsSchema,
  specialistSchema,
  statusSchemaZ,
} from '../utils/validation.js';
import { normalizeTimings, notificationState } from '../services/publicContent.js';

const RESOURCES = [
  {
    path: 'specialists',
    table: 'specialists',
    schema: specialistSchema,
    orderBy: 'sort_order',
    sortable: true,
  },
  {
    path: 'branches',
    table: 'clinic_branches',
    schema: branchSchema,
    orderBy: 'sort_order',
    sortable: true,
    hasTimings: true,
  },
  {
    path: 'medicines',
    table: 'special_medicines',
    schema: medicineSchema,
    orderBy: 'sort_order',
    sortable: true,
  },
  {
    path: 'happy-patients',
    table: 'happy_patients',
    schema: happyPatientSchema,
    orderBy: 'sort_order',
    sortable: true,
  },
  {
    path: 'notifications',
    table: 'notifications',
    schema: notificationSchema,
    orderBy: 'start_date',
    orderAscending: false,
    sortable: false,
  },
];

const SINGLETONS = [
  { path: 'site-settings', table: 'site_settings', schema: siteSettingsSchema },
  { path: 'hero-content', table: 'hero_content', schema: heroSchema },
  { path: 'clinic-information', table: 'clinic_information', schema: aboutSchema },
  { path: 'contact-details', table: 'contact_details', schema: contactSchema },
  { path: 'footer-content', table: 'footer_content', schema: footerSchema },
];

function decorate(resource, row) {
  if (!row) return row;
  if (resource.table === 'notifications') {
    return { ...row, state: notificationState(row) };
  }
  return row;
}

async function listResource(repo, resource) {
  const rows = await repo.list(resource.table, {
    orderBy: resource.orderBy,
    ascending: resource.orderAscending !== false,
  });
  if (!resource.hasTimings) return rows.map((row) => decorate(resource, row));
  const timings = await repo.list('clinic_timings', { orderBy: 'day_of_week', ascending: true });
  return rows.map((branch) => ({
    ...branch,
    timings: normalizeTimings(timings.filter((timing) => String(timing.branch_id) === String(branch.id))),
  }));
}

async function getBranchWithTimings(repo, id) {
  const branch = await repo.find('clinic_branches', id);
  if (!branch) return null;
  const timings = await repo.getTimings(id);
  return { ...branch, timings: normalizeTimings(timings) };
}

function registerResource(router, repo, resource) {
  const base = `/${resource.path}`;

  router.get(
    base,
    asyncHandler(async (_req, res) => {
      res.json({ items: await listResource(repo, resource) });
    }),
  );

  router.post(
    base,
    asyncHandler(async (req, res) => {
      const parsed = resource.schema.parse(req.body ?? {});
      const { timings, ...rowData } = parsed;
      if (resource.table !== 'notifications') {
        const existing = await repo.list(resource.table, { orderBy: 'sort_order', ascending: true });
        if (rowData.sort_order === undefined) {
          const highest = existing.reduce((max, row) => Math.max(max, Number(row.sort_order) || 0), 0);
          rowData.sort_order = highest + 1;
        }
      }

      if (resource.hasTimings) {
        const branch = await repo.insert(resource.table, { ...rowData, id: randomUUID() });
        await repo.replaceTimings(branch.id, timings);
        return res.status(201).json({ item: await getBranchWithTimings(repo, branch.id) });
      }

      const item = await repo.insert(resource.table, { ...rowData, id: randomUUID() });
      return res.status(201).json({ item: decorate(resource, item) });
    }),
  );

  if (resource.sortable) {
    router.patch(
      `${base}/reorder`,
      asyncHandler(async (req, res) => {
        const { ids } = reorderSchema.parse(req.body ?? {});
        const existing = await repo.list(resource.table, { orderBy: 'sort_order', ascending: true });
        const known = new Map(existing.map((row) => [String(row.id), row]));
        const unique = new Set(ids.map(String));
        if (unique.size !== ids.length) {
          throw new AppError(422, 'Each item can appear only once in the display order.');
        }
        const unknown = ids.find((id) => !known.has(String(id)));
        if (unknown) throw new AppError(422, 'One of the items in the display order no longer exists.');

        const ordered = [
          ...ids.map(String),
          ...existing
            .filter((row) => !unique.has(String(row.id)))
            .map((row) => String(row.id)),
        ];
        for (let index = 0; index < ordered.length; index += 1) {
          await repo.update(resource.table, ordered[index], { sort_order: index + 1 });
        }
        res.json({ items: await listResource(repo, resource) });
      }),
    );
  }

  router.patch(
    `${base}/:id/status`,
    asyncHandler(async (req, res) => {
      const { status } = statusSchemaZ.parse(req.body ?? {});
      const existing = await repo.find(resource.table, req.params.id);
      if (!existing) throw new AppError(404, 'This item no longer exists.');

      // Re-validate the saved item when publishing. For Happy Patients this
      // enforces the patient-consent confirmation before it can go live.
      if (resource.table !== 'clinic_branches') {
        resource.schema.parse({ ...existing, status });
      }
      const item = await repo.update(resource.table, req.params.id, { status });
      if (!item) throw new AppError(404, 'This item no longer exists.');
      res.json({ item: decorate(resource, item) });
    }),
  );

  router.put(
    `${base}/:id`,
    asyncHandler(async (req, res) => {
      const existing = await repo.find(resource.table, req.params.id);
      if (!existing) throw new AppError(404, 'This item no longer exists.');

      const parsed = resource.schema.parse(req.body ?? {});
      const { timings, ...rowData } = parsed;
      if (resource.table !== 'notifications' && rowData.sort_order === undefined) {
        rowData.sort_order = existing.sort_order ?? 0;
      }

      if (resource.hasTimings) {
        const updated = await repo.update(resource.table, req.params.id, rowData);
        if (!updated) throw new AppError(404, 'This item no longer exists.');
        await repo.replaceTimings(req.params.id, timings);
        return res.json({ item: await getBranchWithTimings(repo, req.params.id) });
      }

      const updated = await repo.update(resource.table, req.params.id, rowData);
      if (!updated) throw new AppError(404, 'This item no longer exists.');
      return res.json({ item: decorate(resource, updated) });
    }),
  );

  router.delete(
    `${base}/:id`,
    asyncHandler(async (req, res) => {
      const existing = await repo.find(resource.table, req.params.id);
      if (!existing) throw new AppError(404, 'This item no longer exists.');
      await repo.delete(resource.table, req.params.id);
      res.json({ success: true, id: req.params.id });
    }),
  );
}

export function createAdminRouter(repo) {
  const router = Router();

  for (const resource of RESOURCES) {
    registerResource(router, repo, resource);
  }

  for (const singleton of SINGLETONS) {
    router.get(
      `/${singleton.path}`,
      asyncHandler(async (_req, res) => {
        const item = await repo.getSingleton(singleton.table);
        if (!item) throw new AppError(404, 'This content has not been initialised yet. Run the database seed migration.');
        res.json({ item });
      }),
    );

    router.put(
      `/${singleton.path}`,
      asyncHandler(async (req, res) => {
        const existing = await repo.getSingleton(singleton.table);
        if (!existing) throw new AppError(404, 'This content has not been initialised yet. Run the database seed migration.');
        const data = singleton.schema.parse(req.body ?? {});
        const item = await repo.updateSingleton(singleton.table, data);
        res.json({ item });
      }),
    );
  }

  return router;
}
