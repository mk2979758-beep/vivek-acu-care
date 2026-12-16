import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  LoaderCircle,
  Pencil,
  Pill,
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
import { fieldErrorsFrom, publicUrl } from '../utils.js';

const EMPTY = {
  name: '',
  image_url: '',
  description: '',
  intended_use: '',
  patient_information: '',
  how_to_take: '',
  when_to_take: '',
  precautions: '',
  status: 'hidden',
};

export default function MedicinesPage() {
  const { items, loading, error, reload, create, update, remove, setStatus, reorder } =
    useResource('/admin/medicines');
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
      ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, item[key] || ''])),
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
        toast('Medicine updated. Changes are live on the public website.');
      } else {
        await create(payload);
        toast(form.status === 'published' ? 'Medicine added and published.' : 'Medicine saved as hidden.');
      }
      setEditorOpen(false);
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this medicine.');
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
      toast('Medicine display order updated.');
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
      toast(deleteError.message || 'Could not delete this medicine.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Special Medicine"
        description="Manage clinic-approved medicine information. Use only instructions supplied and approved by the clinic administrator — never invent dosages or medical claims."
      >
        <a className="btn ghost" href={publicUrl('/medicines')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
        <button type="button" className="btn primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" /> Add medicine
        </button>
      </PageHeader>

      <div className="info-banner">
        <AlertCircle size={18} aria-hidden="true" />
        <p>
          <strong>Medical safety:</strong> Enter only information the clinic has approved. The public page shows a
          disclaimer asking visitors to consult a doctor before starting any medicine.
        </p>
      </div>

      {loading ? (
        <LoadingBlock label="Loading medicines…" />
      ) : error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={Pill} title="No medicines yet">
            <p>Add a medicine with its description, intended use, patient information, how and when to take it, and precautions.</p>
            <button type="button" className="btn primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" /> Add medicine
            </button>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="item-list">
          {items.map((item, index) => (
            <div className="item-row" key={item.id}>
              <div className="item-thumb">
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <Pill size={26} aria-hidden="true" />}
              </div>
              <div className="item-main">
                <div className="item-title">
                  {item.name} <StatusPill status={item.status} />
                </div>
                <div className="item-sub clamp-2">{item.intended_use}</div>
                <div className="item-sub">{item.description}</div>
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
        title={editingId ? 'Edit medicine' : 'Add medicine'}
        subtitle="Only approved clinic information. The public page shows all fields below."
        size="wide"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn ghost" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="medicine-form" className="btn primary" disabled={saving}>
              {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : 'Save medicine'}
            </button>
          </>
        }
      >
        <form id="medicine-form" onSubmit={handleSave} noValidate>
          <FormError message={formError} />
          <div className="form-grid">
            <Field label="Medicine name" htmlFor="med_name" required error={errors.name}>
              <input
                id="med_name"
                className={`input${errors.name ? ' invalid' : ''}`}
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Publish status" htmlFor="med_status" error={errors.status}>
              <select
                id="med_status"
                className="input"
                value={form.status || 'hidden'}
                onChange={(event) => setField('status', event.target.value)}
              >
                <option value="hidden">Hidden (not on website)</option>
                <option value="published">Published (visible on website)</option>
              </select>
            </Field>
            <Field label="Description" htmlFor="med_description" required full error={errors.description}>
              <textarea
                id="med_description"
                className={`input${errors.description ? ' invalid' : ''}`}
                rows={2}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={4000}
              />
            </Field>
            <Field label="Intended use" htmlFor="med_use" required error={errors.intended_use} hint="What the medicine is used for, exactly as approved by the clinic.">
              <textarea
                id="med_use"
                className={`input${errors.intended_use ? ' invalid' : ''}`}
                rows={2}
                value={form.intended_use}
                onChange={(event) => setField('intended_use', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <Field label="Patient information" htmlFor="med_patient" required error={errors.patient_information} hint="Who should use it, and who should avoid it or ask a doctor first.">
              <textarea
                id="med_patient"
                className={`input${errors.patient_information ? ' invalid' : ''}`}
                rows={2}
                value={form.patient_information}
                onChange={(event) => setField('patient_information', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <Field label="How to take" htmlFor="med_how" required error={errors.how_to_take} hint="Include the approved method and quantity only if the clinic has supplied it.">
              <textarea
                id="med_how"
                className={`input${errors.how_to_take ? ' invalid' : ''}`}
                rows={2}
                value={form.how_to_take}
                onChange={(event) => setField('how_to_take', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <Field label="When to take" htmlFor="med_when" required error={errors.when_to_take} hint="Timing and frequency as approved by the clinic.">
              <textarea
                id="med_when"
                className={`input${errors.when_to_take ? ' invalid' : ''}`}
                rows={2}
                value={form.when_to_take}
                onChange={(event) => setField('when_to_take', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <Field label="Precautions" htmlFor="med_precautions" required full error={errors.precautions}>
              <textarea
                id="med_precautions"
                className={`input${errors.precautions ? ' invalid' : ''}`}
                rows={2}
                value={form.precautions}
                onChange={(event) => setField('precautions', event.target.value)}
                maxLength={3000}
              />
            </Field>
            <div className="full">
              <MediaField
                label="Medicine image"
                hint="Optional. If empty, the website shows a placeholder labelled “दवा की फोटो”."
                value={form.image_url}
                onChange={(value) => setField('image_url', value)}
                type="image"
                folder="medicines"
                error={errors.image_url}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this medicine?"
        message={
          deleteTarget
            ? `“${deleteTarget.name}” will be permanently removed from the website and database. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete medicine"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
