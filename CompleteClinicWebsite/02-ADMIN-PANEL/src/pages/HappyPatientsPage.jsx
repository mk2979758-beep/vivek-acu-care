import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  HeartHandshake,
  LoaderCircle,
  Pencil,
  Play,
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
import { fieldErrorsFrom, formatDate, publicUrl } from '../utils.js';

const EMPTY = {
  patient_label: '',
  is_anonymous: false,
  review_title: '',
  review_description: '',
  video_url: '',
  thumbnail_url: '',
  review_date: '',
  consent_confirmed: false,
  status: 'hidden',
};

export default function HappyPatientsPage() {
  const { items, loading, error, reload, create, update, remove, setStatus, reorder } =
    useResource('/admin/happy-patients');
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
      patient_label: item.patient_label || '',
      is_anonymous: Boolean(item.is_anonymous),
      review_title: item.review_title || '',
      review_description: item.review_description || '',
      video_url: item.video_url || '',
      thumbnail_url: item.thumbnail_url || '',
      review_date: item.review_date ? String(item.review_date).slice(0, 10) : '',
      consent_confirmed: Boolean(item.consent_confirmed),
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
    const payload = {
      ...form,
      review_date: form.review_date || '',
      consent_confirmed: Boolean(form.consent_confirmed),
      is_anonymous: Boolean(form.is_anonymous),
    };
    if (existing) payload.sort_order = existing.sort_order;
    try {
      if (editingId) {
        await update(editingId, payload);
        toast('Patient review updated. Changes are live on the public website.');
      } else {
        await create(payload);
        toast(form.status === 'published' ? 'Patient review added and published.' : 'Patient review saved as hidden.');
      }
      setEditorOpen(false);
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this patient review.');
      setErrors(fieldErrorsFrom(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(item) {
    const next = item.status === 'published' ? 'hidden' : 'published';
    if (next === 'published' && !item.consent_confirmed) {
      toast('Confirm patient consent in Edit before publishing this review.', 'error');
      return;
    }
    setBusyId(item.id);
    try {
      await setStatus(item.id, next);
      toast(next === 'published' ? `${item.review_title} is now published.` : `${item.review_title} is now hidden.`);
    } catch (statusError) {
      toast(statusError.message || 'Could not change the publish status.', 'error');
      setErrors(fieldErrorsFrom(statusError));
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
      toast('Review display order updated.');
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
      toast(`${deleteTarget.review_title} was deleted.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      toast(deleteError.message || 'Could not delete this review.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Happy Patients"
        description="Manage video testimonials. Upload real patient videos and thumbnails, add names or an anonymous label, reorder, publish or hide. Never publish a review without the patient’s consent."
      >
        <a className="btn ghost" href={publicUrl('/happy-patients')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
        <button type="button" className="btn primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" /> Add patient video
        </button>
      </PageHeader>

      <div className="info-banner warn">
        <AlertCircle size={18} aria-hidden="true" />
        <p>
          <strong>Consent is required:</strong> Publish real testimonials only. The website will not show a review
          unless the consent box is confirmed, and the server rejects publishing without it. Never create fake patient
          reviews.
        </p>
      </div>

      {loading ? (
        <LoadingBlock label="Loading patient reviews…" />
      ) : error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={HeartHandshake} title="No patient videos yet">
            <p>Upload a video only when the patient has agreed to let the clinic publish it on the website.</p>
            <button type="button" className="btn primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" /> Add patient video
            </button>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="item-list">
          {items.map((item, index) => (
            <div className="item-row" key={item.id}>
              <div className="item-thumb video-thumb">
                {item.thumbnail_url ? (
                  <img src={item.thumbnail_url} alt="" loading="lazy" />
                ) : (
                  <HeartHandshake size={26} aria-hidden="true" />
                )}
                <Play size={15} className="thumb-play" aria-hidden="true" />
              </div>
              <div className="item-main">
                <div className="item-title">
                  {item.review_title} <StatusPill status={item.status} />
                  {item.is_anonymous ? <span className="pill grey">Anonymous</span> : null}
                  {!item.consent_confirmed ? <span className="pill red">Consent not confirmed</span> : null}
                </div>
                <div className="item-sub">
                  {item.patient_label}
                  {item.review_date ? ` · ${formatDate(item.review_date)}` : ''}
                </div>
                <div className="item-sub clamp-2">{item.review_description}</div>
              </div>
              <div className="item-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(index, -1)}
                  disabled={index === 0 || busyId === 'reorder'}
                  aria-label={`Move ${item.review_title} up`}
                  title="Move up"
                >
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1 || busyId === 'reorder'}
                  aria-label={`Move ${item.review_title} down`}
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
                  aria-label={`Delete ${item.review_title}`}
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
        title={editingId ? 'Edit patient review' : 'Add patient video'}
        subtitle="Visitors tap the video card to open a popup player."
        size="wide"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn ghost" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="patient-form" className="btn primary" disabled={saving}>
              {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : 'Save patient review'}
            </button>
          </>
        }
      >
        <form id="patient-form" onSubmit={handleSave} noValidate>
          <FormError message={formError} />
          <div className="form-grid">
            <Field
              label="Patient name or anonymous label"
              htmlFor="hp_label"
              required
              error={errors.patient_label}
              hint="If the patient prefers privacy, use a label such as “Anonymous patient” and tick the anonymous option."
            >
              <input
                id="hp_label"
                className={`input${errors.patient_label ? ' invalid' : ''}`}
                value={form.patient_label}
                onChange={(event) => setField('patient_label', event.target.value)}
                maxLength={120}
              />
            </Field>
            <Field label="Review date (optional)" htmlFor="hp_date" error={errors.review_date}>
              <input
                id="hp_date"
                type="date"
                className={`input${errors.review_date ? ' invalid' : ''}`}
                value={form.review_date}
                onChange={(event) => setField('review_date', event.target.value)}
              />
            </Field>
            <label className="check-row full">
              <input
                type="checkbox"
                checked={form.is_anonymous}
                onChange={(event) => setField('is_anonymous', event.target.checked)}
              />
              <span>
                <strong>Show an “Anonymous” badge</strong>
                <small>Use this when the patient does not want their name shown.</small>
              </span>
            </label>
            <Field label="Review title" htmlFor="hp_title" required full error={errors.review_title}>
              <input
                id="hp_title"
                className={`input${errors.review_title ? ' invalid' : ''}`}
                value={form.review_title}
                onChange={(event) => setField('review_title', event.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Review description" htmlFor="hp_description" required full error={errors.review_description}>
              <textarea
                id="hp_description"
                className={`input${errors.review_description ? ' invalid' : ''}`}
                rows={4}
                value={form.review_description}
                onChange={(event) => setField('review_description', event.target.value)}
                maxLength={4000}
                placeholder="Describe the patient's experience in their own words, as approved by them."
              />
            </Field>
            <div className="full">
              <MediaField
                label="Patient video"
                hint="Upload an MP4 or WebM video (up to 50 MB) or paste a video URL. Keep the video short and compressed for mobile visitors."
                value={form.video_url}
                onChange={(value) => setField('video_url', value)}
                type="video"
                folder="happy-patients"
                error={errors.video_url}
                required
              />
            </div>
            <div className="full">
              <MediaField
                label="Video thumbnail"
                hint="Upload a 16:9 image from the video. Optional, but strongly recommended so the card looks good before it is played."
                value={form.thumbnail_url}
                onChange={(value) => setField('thumbnail_url', value)}
                type="image"
                folder="happy-patients"
                error={errors.thumbnail_url}
              />
            </div>
            <Field label="Publish status" htmlFor="hp_status" error={errors.status}>
              <select
                id="hp_status"
                className="input"
                value={form.status}
                onChange={(event) => setField('status', event.target.value)}
              >
                <option value="hidden">Hidden (not on website)</option>
                <option value="published">Published (visible on website)</option>
              </select>
            </Field>
            <div className="full">
              <label className={`check-row${errors.consent_confirmed ? ' has-error' : ''}`}>
                <input
                  type="checkbox"
                  checked={form.consent_confirmed}
                  onChange={(event) => setField('consent_confirmed', event.target.checked)}
                />
                <span>
                  <strong>Patient consent confirmed *</strong>
                  <small>
                    I confirm this is a real patient review, the details are accurate, and the patient has given
                    consent for the clinic to publish this video and description on the public website. Publishing is
                    blocked until this is confirmed.
                  </small>
                </span>
              </label>
              {errors.consent_confirmed ? <div className="error-text" style={{ marginTop: 6 }}>{errors.consent_confirmed}</div> : null}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this patient review?"
        message={
          deleteTarget
            ? `“${deleteTarget.review_title}” will be permanently removed from the website and database. The uploaded file stays in the Media Library until you delete it there.`
            : ''
        }
        confirmLabel="Delete review"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
