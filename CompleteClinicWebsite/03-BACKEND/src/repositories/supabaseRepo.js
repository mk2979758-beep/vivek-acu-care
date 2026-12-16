import { AppError } from '../utils/errors.js';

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

function assertTable(table) {
  if (!TABLES.has(table)) throw new AppError(500, 'Unknown data table.');
}

function toAppError(error, action) {
  console.error(`[supabase] ${action}:`, error?.message || error);
  if (error?.code === '23505') return new AppError(409, 'A record with these details already exists.');
  if (error?.code === '23503') return new AppError(409, 'This record is linked to another record and cannot be changed.');
  if (error?.code === '22P02') return new AppError(400, 'One of the submitted values has an invalid format.');
  return new AppError(500, `The database could not complete: ${action}.`);
}

/**
 * Production repository. Uses the Supabase service-role client on the server
 * only. RLS is still enabled in the database as a second line of defence.
 */
export class SupabaseRepository {
  constructor(client) {
    this.db = client;
  }

  async getSingleton(table) {
    assertTable(table);
    const { data, error } = await this.db.from(table).select('*').eq('id', 1).maybeSingle();
    if (error) throw toAppError(error, `reading ${table}`);
    return data;
  }

  async updateSingleton(table, patch) {
    assertTable(table);
    const { data, error } = await this.db
      .from(table)
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('*')
      .single();
    if (error) throw toAppError(error, `saving ${table}`);
    return data;
  }

  async list(table, { orderBy = 'created_at', ascending = true } = {}) {
    assertTable(table);
    const { data, error } = await this.db.from(table).select('*').order(orderBy, { ascending });
    if (error) throw toAppError(error, `listing ${table}`);
    return data || [];
  }

  async find(table, id) {
    assertTable(table);
    const { data, error } = await this.db.from(table).select('*').eq('id', id).maybeSingle();
    if (error) throw toAppError(error, `reading ${table}`);
    return data;
  }

  async insert(table, row) {
    assertTable(table);
    const { data, error } = await this.db.from(table).insert(row).select('*').single();
    if (error) throw toAppError(error, `creating ${table}`);
    return data;
  }

  async update(table, id, patch) {
    assertTable(table);
    const changes = table === 'media_library' ? patch : { ...patch, updated_at: new Date().toISOString() };
    const { data, error } = await this.db
      .from(table)
      .update(changes)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw toAppError(error, `updating ${table}`);
    return data;
  }

  async delete(table, id) {
    assertTable(table);
    const { data, error } = await this.db.from(table).delete().eq('id', id).select('id').maybeSingle();
    if (error) throw toAppError(error, `deleting ${table}`);
    return data;
  }

  async getTimings(branchId) {
    const { data, error } = await this.db
      .from('clinic_timings')
      .select('*')
      .eq('branch_id', branchId)
      .order('day_of_week', { ascending: true });
    if (error) throw toAppError(error, 'reading clinic timings');
    return data || [];
  }

  async replaceTimings(branchId, timings) {
    const rows = timings.map((timing) => ({
      branch_id: branchId,
      day_of_week: timing.day_of_week,
      is_closed: timing.is_closed,
      opens_at: timing.opens_at,
      closes_at: timing.closes_at,
      notes: timing.notes || '',
    }));
    const { data, error } = await this.db
      .from('clinic_timings')
      .upsert(rows, { onConflict: 'branch_id,day_of_week' })
      .select('*');
    if (error) throw toAppError(error, 'saving clinic timings');
    return data || [];
  }
}
