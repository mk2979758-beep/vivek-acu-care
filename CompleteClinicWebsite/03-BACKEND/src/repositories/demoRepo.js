import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError } from '../utils/errors.js';
import { createDemoSeed } from './demoSeed.js';

const TABLES = new Set([
  'site_settings',
  'hero_content',
  'clinic_information',
  'clinic_branches',
  'clinic_timings',
  'specialists',
  'special_medicines',
  'happy_patients',
  'notifications',
  'contact_details',
  'footer_content',
  'media_library',
]);

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function compare(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

/**
 * Local-only repository used for tests and offline preview. Data is saved to a
 * JSON file. It is never used when DATA_MODE=supabase (the production mode).
 */
export class DemoRepository {
  constructor({ dataFile }) {
    this.dataFile = dataFile;
    this.state = this.#load();
  }

  #load() {
    try {
      if (fs.existsSync(this.dataFile)) {
        const parsed = JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
        if (parsed && parsed.tables) return parsed;
      }
    } catch (error) {
      console.warn('[demo] Could not read demo data file. Creating a fresh store.', error.message);
    }
    const seeded = createDemoSeed();
    const state = { version: 1, tables: seeded };
    this.#write(state);
    return state;
  }

  #write(state = this.state) {
    fs.mkdirSync(path.dirname(this.dataFile), { recursive: true });
    fs.writeFileSync(this.dataFile, JSON.stringify(state, null, 2));
  }

  #table(table) {
    if (!TABLES.has(table)) throw new AppError(500, 'Unknown data table.');
    if (!this.state.tables[table]) this.state.tables[table] = [];
    return this.state.tables[table];
  }

  async getSingleton(table) {
    return clone(this.#table(table)[0] ?? null);
  }

  async updateSingleton(table, patch) {
    const rows = this.#table(table);
    if (!rows.length) throw new AppError(404, 'Website content is not initialised.');
    rows[0] = { ...rows[0], ...clone(patch), updated_at: new Date().toISOString() };
    this.#write();
    return clone(rows[0]);
  }

  async list(table, { orderBy = 'created_at', ascending = true } = {}) {
    const rows = clone(this.#table(table));
    rows.sort((a, b) => {
      const primary = compare(a[orderBy], b[orderBy]);
      if (primary !== 0) return ascending ? primary : -primary;
      return compare(a.id, b.id);
    });
    return rows;
  }

  async find(table, id) {
    return clone(this.#table(table).find((row) => String(row.id) === String(id)) ?? null);
  }

  async insert(table, row) {
    const rows = this.#table(table);
    const now = new Date().toISOString();
    const created = { id: randomUUID(), created_at: now, updated_at: now, ...clone(row) };
    rows.push(created);
    this.#write();
    return clone(created);
  }

  async update(table, id, patch) {
    const rows = this.#table(table);
    const index = rows.findIndex((row) => String(row.id) === String(id));
    if (index === -1) return null;
    rows[index] = { ...rows[index], ...clone(patch), updated_at: new Date().toISOString() };
    this.#write();
    return clone(rows[index]);
  }

  async delete(table, id) {
    const rows = this.#table(table);
    const index = rows.findIndex((row) => String(row.id) === String(id));
    if (index === -1) return null;
    const [removed] = rows.splice(index, 1);
    if (table === 'clinic_branches') {
      this.state.tables.clinic_timings = this.#table('clinic_timings').filter(
        (timing) => String(timing.branch_id) !== String(id),
      );
    }
    this.#write();
    return { id: removed.id };
  }

  async getTimings(branchId) {
    return clone(
      this.#table('clinic_timings')
        .filter((timing) => String(timing.branch_id) === String(branchId))
        .sort((a, b) => a.day_of_week - b.day_of_week),
    );
  }

  async replaceTimings(branchId, timings) {
    const others = this.#table('clinic_timings').filter(
      (timing) => String(timing.branch_id) !== String(branchId),
    );
    const saved = timings.map((timing) => ({
      id: randomUUID(),
      branch_id: branchId,
      day_of_week: timing.day_of_week,
      is_closed: timing.is_closed,
      opens_at: timing.opens_at,
      closes_at: timing.closes_at,
      notes: timing.notes || '',
    }));
    const existing = this.#table('clinic_timings').filter(
      (timing) => String(timing.branch_id) === String(branchId),
    );
    saved.forEach((row) => {
      const old = existing.find((item) => item.day_of_week === row.day_of_week);
      if (old) row.id = old.id;
    });
    this.state.tables.clinic_timings = [...others, ...saved];
    this.#write();
    return clone(saved);
  }
}
