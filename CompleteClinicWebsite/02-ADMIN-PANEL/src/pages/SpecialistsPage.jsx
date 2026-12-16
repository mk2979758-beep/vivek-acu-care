import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Stethoscope,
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
import { fieldErrorsFrom, publicUrl } from '../utils.js';

const EMPTY = {
  name: '',
  qualification: '',
  specialization: '',
  experience: '',
  description: '',
  photo_url: '',
  status: 'hidden',
};

export default function SpecialistsPage() {
  const { items, loading, error, reload, create, update, remove, setStatus, reorder } =
    useResource('/admin/specialists');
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
    setForm(EMPTY);
    setEditingId(null);
    setErrors({});
    setFormError('');
    setEditorOpen(true);
  }

  function openEdit(item) {
    setForm({
      name: item.name || '',
      qualification: item.qualification || '',
      specialization: item.specialization || '',
      experience: item.experience || '',
      description: item.description || '',
      photo_url: item.photo_url || '',
      status: item.status || 'hidden',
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

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    const existing = items.find((item) => item.id === editingId);
    const payload = { ...form };
    if (existing) payload.sort_order = existing.sort_order;
    try {
      if (editingId) {
        await update(editingId, payload);
        toast('Specialist updated. Changes are live on the public website.');
      } else {
        await create(payload);
        toast(form.status === 'published' ? 'Specialist added and published.' : 'Specialist saved as hidden.');
      }
      setEditorOpen(false);
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this specialist.');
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
      toast('Display order updated.');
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
      toast(`${deleteTarget.name} was deleted.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      toast(deleteError.message || 'Could not delete this specialist.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Specialists"
        description="Add, edit, reorder, publish or hide specialist profiles. Only published profiles appear on the public website."
      >
        <a className="btn ghost" href={publicUrl('/specialists')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
        <button type="button" className="btn primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" /> Add specialist
        </button>
      </PageHeader>

      {loading ? (
        <LoadingBlock label="Loading specialists…" />
      ) : error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={Stethoscope} title="No specialists yet">
            <p>Add your first specialist with a photo, qualification, specialization and experience.</p>
            <button type="button" className="btn primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" /> Add specialist
            </button>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="item-list">
          {items.map((item, index) => (
            <div className="item-row" key={item.id}>
              <div className="item-thumb">
                {item.photo_url ? (
                  <img src={item.photo_url} alt="" loading="lazy" />
                ) : (
                  <span>{(item.name || 'S').replace(/^Dr\.?\s*/i, '').trim().charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="item-main">
                <div className="item-title">
                  {item.name} <StatusPill status={item.status} />
                </div>
                <div className="item-sub">
                  {[item.qualification, item.specialization, item.experience].filter(Boolean).join(' · ') || 'No details yet'}
                </div>
                {item.description ? <div className="item-sub clamp-2">{item.description}</div> : null}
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
        title={editingId ? 'Edit specialist' : 'Add specialist'}
        subtitle="Only published profiles are shown to visitors."
        busy={saving}
        footer={
          <>
            <button type="button" className="btn ghost" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="specialist-form" className="btn primary" disabled={saving}>
              {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : 'Save specialist'}
            </button>
          </>
        }
      >
        <form id="specialist-form" onSubmit={handleSave} noValidate>
          <FormError message={formError} />
          <div className="form-grid">
            <Field label="Full name" htmlFor="sp_name" required error={errors.name}>
              <input
                id="sp_name"
                className={`input${errors.name ? ' invalid' : ''}`}
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                maxLength={160}
                placeholder="Dr. Full Name"
              />
            </Field>
            <Field label="Qualification" htmlFor="sp_qualification" error={errors.qualification} hint="For example: BAMS, BNYS, Diploma in Acupressure.">
              <input
                id="sp_qualification"
                className="input"
                value={form.qualification}
                onChange={(event) => setField('qualification', event.target.value)}
                maxLength={250}
              />
            </Field>
            <Field label="Specialization" htmlFor="sp_specialization" required error={errors.specialization}>
              <input
                id="sp_specialization"
                className={`input${errors.specialization ? ' invalid' : ''}`}
                value={form.specialization}
                onChange={(event) => setField('specialization', event.target.value)}
                maxLength={250}
                placeholder="Acupressure Practitioner"
              />
            </Field>
            <Field label="Experience" htmlFor="sp_experience" error={errors.experience}>
              <input
                id="sp_experience"
                className="input"
                value={form.experience}
                onChange={(event) => setField('experience', event.target.value)}
                maxLength={120}
                placeholder="8+ years"
              />
            </Field>
            <Field label="Publish status" htmlFor="sp_status" error={errors.status} hint="Publish now, or save as hidden and publish later.">
              <select
                id="sp_status"
                className="input"
                value={form.status}
                onChange={(event) => setField('status', event.target.value)}
              >
                <option value="hidden">Hidden (not on website)</option>
                <option value="published">Published (visible on website)</option>
              </select>
            </Field>
            <Field label="Description" htmlFor="sp_description" full error={errors.description} hint="Write a short, accurate introduction. Only add qualifications and experience the clinic can verify.">
              <textarea
                id="sp_description"
                className="input"
                rows={4}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={4000}
              />
            </Field>
            <div className="full">
              <MediaField
                label="Specialist photo"
                hint="Portrait photo works best. If empty, the website shows the specialist's initials."
                value={form.photo_url}
                onChange={(value) => setField('photo_url', value)}
                type="image"
                folder="specialists"
                error={errors.photo_url}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this specialist?"
        message={
          deleteTarget
            ? `“${deleteTarget.name}” will be permanently removed from the website and database. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete specialist"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
