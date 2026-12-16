import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useResource } from '../hooks.js';
import MediaField from '../components/MediaField.jsx';
import {
  ConfirmDialog,
  EmptyAdmin,
  Field,
  FormError,
  LoadingBlock,
  Modal,
  PageHeader,
  StatusPill,
  useToast,
} from '../ui.jsx';
import {
  DAY_NAMES,
  defaultTimings,
  fieldErrorsFrom,
  formatTime,
  fromDateTimeLocal,
  publicUrl,
  toDateTimeLocal,
} from '../utils.js';

const EMPTY = {
  name: '',
  address: '',
  phone: '',
  maps_url: '',
  description: '',
  image_url: '',
  hours_note: '',
  temporarily_closed: false,
  temporary_closure_note: '',
  closure_until: '',
  status: 'hidden',
  timings: defaultTimings(),
};

function timingSummary(branch) {
  const timings = branch.timings || [];
  if (!timings.length) return 'No weekly timings saved';
  const closed = timings.filter((timing) => timing.is_closed).map((timing) => DAY_NAMES[timing.day_of_week]);
  const flexible = timings.filter((timing) => !timing.is_closed && !timing.opens_at && !timing.closes_at);
  if (flexible.length === timings.length) return 'Timings: call to confirm';
  const parts = [];
  const openDays = timings.filter((timing) => !timing.is_closed && timing.opens_at && timing.closes_at);
  if (openDays.length) {
    const first = openDays[0];
    const uniform = openDays.every(
      (timing) => timing.opens_at === first.opens_at && timing.closes_at === first.closes_at,
    );
    if (uniform) parts.push(`${formatTime(first.opens_at)} – ${formatTime(first.closes_at)} (${openDays.length} days)`);
    else parts.push(`${openDays.length} days with fixed hours`);
  }
  if (closed.length) parts.push(`Closed: ${closed.join(', ')}`);
  return parts.join(' · ') || 'Timings saved';
}

export default function ClinicsPage() {
  const { items, loading, error, reload, create, update, remove, setStatus, reorder } =
    useResource('/admin/branches');
  const toast = useToast();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  function openCreate() {
    setForm({ ...EMPTY, timings: defaultTimings() });
    setEditingId(null);
    setErrors({});
    setFormError('');
    setEditorOpen(true);
  }

  function openEdit(item) {
    setForm({
      name: item.name || '',
      address: item.address || '',
      phone: item.phone || '',
      maps_url: item.maps_url || '',
      description: item.description || '',
      image_url: item.image_url || '',
      hours_note: item.hours_note || '',
      temporarily_closed: Boolean(item.temporarily_closed),
      temporary_closure_note: item.temporary_closure_note || '',
      closure_until: toDateTimeLocal(item.closure_until),
      status: item.status || 'hidden',
      timings: DAY_NAMES.map((_, day) => {
        const timing = (item.timings || []).find((entry) => Number(entry.day_of_week) === day) || {};
        return {
          day_of_week: day,
          is_closed: Boolean(timing.is_closed),
          opens_at: timing.opens_at || '',
          closes_at: timing.closes_at || '',
          notes: timing.notes || '',
        };
      }),
    });
    setEditingId(item.id);
    setErrors({});
    setFormError('');
    setEditorOpen(true);
  }

  function closeEditor() {
    if (saving) return;
    setEditorOpen(false);
  }

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updateTiming(day, key, value) {
    setForm((prev) => ({
      ...prev,
      timings: prev.timings.map((timing) =>
        timing.day_of_week === day ? { ...timing, [key]: value } : timing,
      ),
    }));
    setErrors((prev) => ({ ...prev, timings: undefined }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    const existing = items.find((item) => item.id === editingId);
    const payload = {
      name: form.name,
      address: form.address,
      phone: form.phone,
      maps_url: form.maps_url,
      description: form.description,
      image_url: form.image_url,
      hours_note: form.hours_note,
      temporarily_closed: Boolean(form.temporarily_closed),
      temporary_closure_note: form.temporarily_closed ? form.temporary_closure_note : '',
      closure_until: form.temporarily_closed ? fromDateTimeLocal(form.closure_until) : '',
      status: form.status,
      timings: form.timings.map((timing) => ({
        day_of_week: timing.day_of_week,
        is_closed: Boolean(timing.is_closed),
        opens_at: timing.is_closed ? '' : timing.opens_at || '',
        closes_at: timing.is_closed ? '' : timing.closes_at || '',
        notes: timing.notes || '',
      })),
    };
    if (existing) payload.sort_order = existing.sort_order;
    try {
      if (editingId) {
        await update(editingId, payload);
        toast('Clinic updated. Changes are live on the public website.');
      } else {
        await create(payload);
        toast(form.status === 'published' ? 'Clinic added and published.' : 'Clinic saved as hidden.');
      }
      setEditorOpen(false);
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this clinic.');
      setErrors(fieldErrorsFrom(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(item) {
    const next = item.status === 'published' ? 'hidden' : 'published';
    setBusyId(item.id);
    try {
      await setStatus(item.id, next);
      toast(next === 'published' ? `${item.name} is now published.` : `${item.name} is now hidden.`);
    } catch (statusError) {
      toast(statusError.message || 'Could not change the publish status.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function move(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setBusyId('reorder');
    try {
      await reorder(next.map((item) => item.id));
      toast('Clinic display order updated.');
    } catch (reorderError) {
      toast(reorderError.message || 'Could not update the order.', 'error');
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await remove(deleteTarget.id);
      toast(`${deleteTarget.name} and its weekly timings were deleted.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      toast(deleteError.message || 'Could not delete this clinic.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Clinics and Timings"
        description="Manage every clinic branch: address, phone, Google Maps link, weekly opening hours, closed days and temporary closure notices."
      >
        <a className="btn ghost" href={publicUrl('/clinics')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
        <button type="button" className="btn primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" /> Add clinic
        </button>
      </PageHeader>

      {loading ? (
        <LoadingBlock label="Loading clinics…" />
      ) : error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={MapPin} title="No clinics yet">
            <p>Add a clinic branch with its address, phone number, map link and timings.</p>
            <button type="button" className="btn primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" /> Add clinic
            </button>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="item-list">
          {items.map((item, index) => (
            <div className="item-row" key={item.id}>
              <div className="item-thumb">
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <MapPin size={26} aria-hidden="true" />}
              </div>
              <div className="item-main">
                <div className="item-title">
                  {item.name} <StatusPill status={item.status} />
                  {item.temporarily_closed ? <span className="pill red">Temporarily closed</span> : null}
                </div>
                <div className="item-sub">{item.address}</div>
                <div className="item-sub">
                  {timingSummary(item)}
                  {item.phone ? ` · ${item.phone}` : ''}
                </div>
              </div>
              <div className="item-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(index, -1)}
                  disabled={index === 0 || busyId === 'reorder'}
                  aria-label={`Move ${item.name} up`}
                  title="Move up"
                >
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1 || busyId === 'reorder'}
                  aria-label={`Move ${item.name} down`}
                  title="Move down"
                >
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => handleStatus(item)}
                  disabled={busyId === item.id}
                >
                  {busyId === item.id ? (
                    <LoaderCircle size={14} className="spin" aria-hidden="true" />
                  ) : item.status === 'published' ? (
                    <EyeOff size={14} aria-hidden="true" />
                  ) : (
                    <Eye size={14} aria-hidden="true" />
                  )}
                  {item.status === 'published' ? 'Hide' : 'Publish'}
                </button>
                <button type="button" className="btn ghost sm" onClick={() => openEdit(item)}>
                  <Pencil size={14} aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  className="btn danger sm"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.name}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editingId ? 'Edit clinic' : 'Add clinic'}
        subtitle="Weekly timings are saved together with the branch."
        size="wide"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn ghost" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="branch-form" className="btn primary" disabled={saving}>
              {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : 'Save clinic'}
            </button>
          </>
        }
      >
        <form id="branch-form" onSubmit={handleSave} noValidate>
          <FormError message={formError} />

          <h3 className="form-section-title">Branch details</h3>
          <div className="form-grid">
            <Field label="Branch name" htmlFor="br_name" required error={errors.name}>
              <input
                id="br_name"
                className={`input${errors.name ? ' invalid' : ''}`}
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                maxLength={160}
                placeholder="Salempur Clinic"
              />
            </Field>
            <Field label="Phone number" htmlFor="br_phone" error={errors.phone} hint="Include the country code, for example +916386491513.">
              <input
                id="br_phone"
                className={`input${errors.phone ? ' invalid' : ''}`}
                value={form.phone}
                onChange={(event) => setField('phone', event.target.value)}
                maxLength={40}
              />
            </Field>
            <Field label="Full address" htmlFor="br_address" required full error={errors.address}>
              <textarea
                id="br_address"
                className={`input${errors.address ? ' invalid' : ''}`}
                rows={2}
                value={form.address}
                onChange={(event) => setField('address', event.target.value)}
                maxLength={800}
              />
            </Field>
            <Field
              label="Google Maps link"
              htmlFor="br_maps"
              full
              error={errors.maps_url}
              hint="Paste the full link starting with https://. Visitors use this for directions."
            >
              <input
                id="br_maps"
                className={`input${errors.maps_url ? ' invalid' : ''}`}
                value={form.maps_url}
                onChange={(event) => setField('maps_url', event.target.value)}
                maxLength={2048}
                placeholder="https://maps.app.goo.gl/..."
              />
            </Field>
            <Field label="Publish status" htmlFor="br_status" error={errors.status}>
              <select
                id="br_status"
                className="input"
                value={form.status}
                onChange={(event) => setField('status', event.target.value)}
              >
                <option value="hidden">Hidden (not on website)</option>
                <option value="published">Published (visible on website)</option>
              </select>
            </Field>
            <Field
              label="General timings note"
              htmlFor="br_hours_note"
              error={errors.hours_note}
              hint="Optional note shown under the weekly timings, for example “Please call before visiting.”"
            >
              <input
                id="br_hours_note"
                className={`input${errors.hours_note ? ' invalid' : ''}`}
                value={form.hours_note}
                onChange={(event) => setField('hours_note', event.target.value)}
                maxLength={300}
              />
            </Field>
            <Field label="Branch description" htmlFor="br_description" full error={errors.description} hint="Optional. Shown on the clinic card.">
              <textarea
                id="br_description"
                className="input"
                rows={3}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <div className="full">
              <MediaField
                label="Branch image"
                hint="Optional. Add a photo of the clinic building or entrance."
                value={form.image_url}
                onChange={(value) => setField('image_url', value)}
                type="image"
                folder="branches"
                error={errors.image_url}
              />
            </div>
          </div>

          <h3 className="form-section-title">Temporary closure</h3>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.temporarily_closed}
              onChange={(event) => setField('temporarily_closed', event.target.checked)}
            />
            <span>
              <strong>This clinic is temporarily closed</strong>
              <small>A “Temporarily closed” notice will show on the public website until you untick this box.</small>
            </span>
          </label>
          {form.temporarily_closed ? (
            <div className="form-grid" style={{ marginTop: 14 }}>
              <Field
                label="Closure note"
                htmlFor="br_closure_note"
                full
                error={errors.temporary_closure_note}
                hint="Tell visitors why the clinic is closed and when to check again."
              >
                <textarea
                  id="br_closure_note"
                  className={`input${errors.temporary_closure_note ? ' invalid' : ''}`}
                  rows={2}
                  value={form.temporary_closure_note}
                  onChange={(event) => setField('temporary_closure_note', event.target.value)}
                  maxLength={800}
                  placeholder="Closed for maintenance. Please call before visiting."
                />
              </Field>
              <Field label="Expected reopening date (optional)" htmlFor="br_closure_until" error={errors.closure_until}>
                <input
                  id="br_closure_until"
                  type="datetime-local"
                  className={`input${errors.closure_until ? ' invalid' : ''}`}
                  value={form.closure_until}
                  onChange={(event) => setField('closure_until', event.target.value)}
                />
              </Field>
            </div>
          ) : null}

          <h3 className="form-section-title">Weekly opening hours</h3>
          <p className="hint" style={{ marginBottom: 12 }}>
            Tick <strong>Closed</strong> for closed days. Enter opening and closing times for open days. If hours are not
            fixed, leave both times blank and write a note such as “Call to confirm timing”.
          </p>
          {errors.timings ? <div className="error-text" style={{ marginBottom: 10 }}>{errors.timings}</div> : null}
          <div className="timings-editor">
            {form.timings.map((timing) => (
              <div className="timing-row" key={timing.day_of_week}>
                <strong className="timing-day">{DAY_NAMES[timing.day_of_week]}</strong>
                <label className="timing-closed">
                  <input
                    type="checkbox"
                    checked={timing.is_closed}
                    onChange={(event) => updateTiming(timing.day_of_week, 'is_closed', event.target.checked)}
                  />
                  Closed
                </label>
                <input
                  type="time"
                  className="input"
                  aria-label={`${DAY_NAMES[timing.day_of_week]} opening time`}
                  value={timing.is_closed ? '' : timing.opens_at || ''}
                  disabled={timing.is_closed}
                  onChange={(event) => updateTiming(timing.day_of_week, 'opens_at', event.target.value)}
                />
                <input
                  type="time"
                  className="input"
                  aria-label={`${DAY_NAMES[timing.day_of_week]} closing time`}
                  value={timing.is_closed ? '' : timing.closes_at || ''}
                  disabled={timing.is_closed}
                  onChange={(event) => updateTiming(timing.day_of_week, 'closes_at', event.target.value)}
                />
                <input
                  type="text"
                  className="input"
                  aria-label={`${DAY_NAMES[timing.day_of_week]} note`}
                  placeholder="Note (optional if times are set)"
                  value={timing.notes}
                  onChange={(event) => updateTiming(timing.day_of_week, 'notes', event.target.value)}
                  maxLength={200}
                />
              </div>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            Closing time must be after opening time. For days with no fixed hours, a note is required.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this clinic?"
        message={
          deleteTarget
            ? `“${deleteTarget.name}” and its weekly timings will be permanently removed. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete clinic"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
