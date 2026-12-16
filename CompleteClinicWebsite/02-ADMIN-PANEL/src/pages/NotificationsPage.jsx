import { useState } from 'react';
import {
  AlertCircle,
  Bell,
  ExternalLink,
  Eye,
  EyeOff,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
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
  fieldErrorsFrom,
  formatDateTime,
  fromDateTimeLocal,
  publicUrl,
  toDateTimeLocal,
} from '../utils.js';

function blankForm() {
  return {
    title: '',
    description: '',
    image_url: '',
    start_date: toDateTimeLocal(new Date().toISOString()),
    end_date: '',
    status: 'hidden',
  };
}

function sortByStart(items) {
  return [...items].sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());
}

export default function NotificationsPage() {
  const { items, setItems, loading, error, reload, create, update, remove, setStatus } =
    useResource('/admin/notifications');
  const toast = useToast();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  function openCreate() {
    setForm(blankForm());
    setEditingId(null);
    setErrors({});
    setFormError('');
    setEditorOpen(true);
  }

  function openEdit(item) {
    setForm({
      title: item.title || '',
      description: item.description || '',
      image_url: item.image_url || '',
      start_date: toDateTimeLocal(item.start_date),
      end_date: toDateTimeLocal(item.end_date),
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
    const payload = {
      title: form.title,
      description: form.description,
      image_url: form.image_url,
      start_date: fromDateTimeLocal(form.start_date),
      end_date: form.end_date ? fromDateTimeLocal(form.end_date) : '',
      status: form.status,
    };
    try {
      if (editingId) {
        const updated = await update(editingId, payload);
        setItems((prev) => sortByStart(prev.map((item) => (item.id === updated.id ? updated : item))));
        toast('Notification updated.');
      } else {
        const created = await create(payload);
        setItems((prev) => sortByStart([...prev, created]));
        toast(created.state === 'active' ? 'Notification added and live.' : created.state === 'scheduled' ? 'Notification added and scheduled.' : 'Notification saved.');
      }
      setEditorOpen(false);
    } catch (saveError) {
      setFormError(saveError.message || 'Could not save this notification.');
      setErrors(fieldErrorsFrom(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(item) {
    const next = item.status === 'published' ? 'hidden' : 'published';
    setBusyId(item.id);
    try {
      const updated = await setStatus(item.id, next);
      if (next === 'hidden') {
        toast('Notification hidden from the public website.');
      } else if (updated.state === 'expired') {
        toast('Saved as published, but this notice is already expired, so the website keeps it hidden.', 'error');
      } else if (updated.state === 'scheduled') {
        toast(`Notification scheduled. It will appear automatically on ${formatDateTime(updated.start_date)}.`);
      } else {
        toast('Notification is now live on the public website.');
      }
    } catch (statusError) {
      toast(statusError.message || 'Could not change the publish status.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function refresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await remove(deleteTarget.id);
      toast(`${deleteTarget.title} was deleted.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      toast(deleteError.message || 'Could not delete this notification.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Create, schedule, edit, publish or hide clinic notices. Notifications appear automatically between their start and end date, and expired notices are hidden automatically."
      >
        <a className="btn ghost" href={publicUrl('/notifications')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
        <button type="button" className="btn ghost" onClick={refresh} disabled={refreshing || loading}>
          <RefreshCw size={15} className={refreshing ? 'spin' : ''} aria-hidden="true" /> Refresh status
        </button>
        <button type="button" className="btn primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" /> New notification
        </button>
      </PageHeader>

      <div className="info-banner">
        <AlertCircle size={18} aria-hidden="true" />
        <p>
          <strong>How scheduling works:</strong> A published notification is visible only while the current date and
          time are between its start and end date. Leave the end date empty for a notice with no end. An expired notice
          is hidden from visitors automatically; you can still see it here.
        </p>
      </div>

      {loading ? (
        <LoadingBlock label="Loading notifications…" />
      ) : error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={Bell} title="No notifications yet">
            <p>Create a notice for a holiday closure, a schedule change or any important clinic update.</p>
            <button type="button" className="btn primary" onClick={openCreate}>
              <Plus size={16} aria-hidden="true" /> New notification
            </button>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="item-list">
          {items.map((item) => (
            <div className="item-row" key={item.id}>
              <div className="item-thumb">
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <Bell size={26} aria-hidden="true" />}
              </div>
              <div className="item-main">
                <div className="item-title">
                  {item.title} <StatusPill status={item.status} state={item.state} />
                </div>
                <div className="item-sub">
                  Starts {formatDateTime(item.start_date)}
                  {item.end_date ? ` · Ends ${formatDateTime(item.end_date)}` : ' · No end date'}
                </div>
                <div className="item-sub clamp-2">{item.description}</div>
              </div>
              <div className="item-actions">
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
                  aria-label={`Delete ${item.title}`}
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
        title={editingId ? 'Edit notification' : 'New notification'}
        subtitle="Use the clinic’s local time in the date and time fields."
        size="wide"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn ghost" onClick={closeEditor} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="notification-form" className="btn primary" disabled={saving}>
              {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : 'Save notification'}
            </button>
          </>
        }
      >
        <form id="notification-form" onSubmit={handleSave} noValidate>
          <FormError message={formError} />
          <div className="form-grid">
            <Field label="Title" htmlFor="nt_title" required full error={errors.title}>
              <input
                id="nt_title"
                className={`input${errors.title ? ' invalid' : ''}`}
                value={form.title}
                onChange={(event) => setField('title', event.target.value)}
                maxLength={200}
                placeholder="Clinic closed on Thursday"
              />
            </Field>
            <Field label="Description" htmlFor="nt_description" required full error={errors.description}>
              <textarea
                id="nt_description"
                className={`input${errors.description ? ' invalid' : ''}`}
                rows={4}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={5000}
              />
            </Field>
            <Field
              label="Start date and time"
              htmlFor="nt_start"
              required
              error={errors.start_date}
              hint="The notice becomes visible at this time, if it is published."
            >
              <input
                id="nt_start"
                type="datetime-local"
                className={`input${errors.start_date ? ' invalid' : ''}`}
                value={form.start_date}
                onChange={(event) => setField('start_date', event.target.value)}
              />
            </Field>
            <Field
              label="End date and time (optional)"
              htmlFor="nt_end"
              error={errors.end_date}
              hint="The notice hides automatically after this time. Leave empty for no end."
            >
              <input
                id="nt_end"
                type="datetime-local"
                className={`input${errors.end_date ? ' invalid' : ''}`}
                value={form.end_date}
                onChange={(event) => setField('end_date', event.target.value)}
              />
            </Field>
            <Field label="Publish status" htmlFor="nt_status" error={errors.status}>
              <select
                id="nt_status"
                className="input"
                value={form.status}
                onChange={(event) => setField('status', event.target.value)}
              >
                <option value="hidden">Hidden (not on website)</option>
                <option value="published">Published (active during scheduled dates)</option>
              </select>
            </Field>
            <div className="full">
              <MediaField
                label="Notification image"
                hint="Optional. A small banner image shown with the notification."
                value={form.image_url}
                onChange={(value) => setField('image_url', value)}
                type="image"
                folder="notifications"
                error={errors.image_url}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this notification?"
        message={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently removed from the website and database. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete notification"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
