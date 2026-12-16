import { AppError } from '../utils/errors.js';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function normalizeTime(value) {
  if (!value) return null;
  return String(value).slice(0, 5);
}

function normalizeTimings(rows = []) {
  return rows
    .map((row) => ({
      id: row.id,
      branch_id: row.branch_id,
      day_of_week: Number(row.day_of_week),
      day_name: DAY_NAMES[Number(row.day_of_week)] || '',
      is_closed: Boolean(row.is_closed),
      opens_at: normalizeTime(row.opens_at),
      closes_at: normalizeTime(row.closes_at),
      notes: row.notes || '',
    }))
    .sort((a, b) => a.day_of_week - b.day_of_week);
}

export function notificationState(row, now = Date.now()) {
  if (row.status !== 'published') return 'hidden';
  const start = new Date(row.start_date).getTime();
  const end = row.end_date ? new Date(row.end_date).getTime() : null;
  if (now < start) return 'scheduled';
  if (end !== null && now > end) return 'expired';
  return 'active';
}

export function isNotificationPublic(row, now = Date.now()) {
  if (row.status !== 'published') return false;
  return notificationState(row, now) === 'active';
}

/**
 * Build the complete public payload from any repository that implements the
 * shared repository interface. Only published, approved content is returned.
 */
export async function buildPublicContent(repo) {
  const now = Date.now();
  const [
    settings,
    hero,
    about,
    contact,
    footer,
    specialists,
    branches,
    timings,
    medicines,
    patients,
    notifications,
  ] = await Promise.all([
    repo.getSingleton('site_settings'),
    repo.getSingleton('hero_content'),
    repo.getSingleton('clinic_information'),
    repo.getSingleton('contact_details'),
    repo.getSingleton('footer_content'),
    repo.list('specialists', { orderBy: 'sort_order', ascending: true }),
    repo.list('clinic_branches', { orderBy: 'sort_order', ascending: true }),
    repo.list('clinic_timings', { orderBy: 'day_of_week', ascending: true }),
    repo.list('special_medicines', { orderBy: 'sort_order', ascending: true }),
    repo.list('happy_patients', { orderBy: 'sort_order', ascending: true }),
    repo.list('notifications', { orderBy: 'start_date', ascending: false }),
  ]);

  if (!settings || !hero || !about || !contact || !footer) {
    throw new AppError(503, 'Website content is not initialised. Run the database seed migration.');
  }

  const publishedBranches = branches.filter((branch) => branch.status === 'published');
  const branchIds = new Set(publishedBranches.map((branch) => branch.id));
  const timingsByBranch = new Map();
  for (const timing of timings) {
    if (!branchIds.has(timing.branch_id)) continue;
    if (!timingsByBranch.has(timing.branch_id)) timingsByBranch.set(timing.branch_id, []);
    timingsByBranch.get(timing.branch_id).push(timing);
  }

  return {
    site_settings: settings,
    hero: {
      ...hero,
      stats: Array.isArray(hero.stats) ? hero.stats : [],
      focus_areas: Array.isArray(hero.focus_areas) ? hero.focus_areas : [],
    },
    about,
    contact: {
      ...contact,
      phones: Array.isArray(contact.phones) ? contact.phones : [],
    },
    footer: {
      ...footer,
      links: Array.isArray(footer.links) ? footer.links : [],
    },
    specialists: specialists.filter((item) => item.status === 'published'),
    branches: publishedBranches.map((branch) => ({
      ...branch,
      timings: normalizeTimings(timingsByBranch.get(branch.id) || []),
    })),
    medicines: medicines.filter((item) => item.status === 'published'),
    happy_patients: patients.filter(
      (item) => item.status === 'published' && item.consent_confirmed === true,
    ),
    notifications: notifications
      .filter((item) => isNotificationPublic(item, now))
      .map((item) => ({ ...item, state: 'active' })),
    generated_at: new Date(now).toISOString(),
  };
}

export { normalizeTimings, DAY_NAMES };
