import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Film,
  ImagePlus,
  Images,
  LoaderCircle,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { adminApi } from '../api.js';
import {
  ConfirmDialog,
  EmptyAdmin,
  FormError,
  LoadingBlock,
  PageHeader,
  Pill,
  useToast,
} from '../ui.jsx';
import { formatBytes, formatDateTime } from '../utils.js';

const FOLDERS = [
  'general',
  'branding',
  'hero',
  'about',
  'specialists',
  'branches',
  'medicines',
  'happy-patients',
  'notifications',
];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];

export default function MediaLibraryPage() {
  const toast = useToast();
  const fileRef = useRef(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [folder, setFolder] = useState('general');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.get('/admin/media');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError.message || 'Could not load the media library.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadFile(file) {
    if (!file) return;
    const isImage = IMAGE_TYPES.includes(file.type);
    const isVideo = VIDEO_TYPES.includes(file.type);
    if (!isImage && !isVideo) {
      toast('Unsupported file. Use JPG, PNG, WebP, GIF, MP4 or WebM only.', 'error');
      return;
    }
    if (isImage && file.size > 10 * 1024 * 1024) {
      toast('Images must be 10 MB or smaller.', 'error');
      return;
    }
    if (isVideo && file.size > 50 * 1024 * 1024) {
      toast('Videos must be 50 MB or smaller.', 'error');
      return;
    }

    setUploading(true);
    try {
      const data = await adminApi.upload(file, folder);
      setItems((prev) => [data.item, ...prev]);
      toast(`${file.name} uploaded to the media library.`);
    } catch (uploadError) {
      toast(uploadError.message || 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleFileChange(event) {
    uploadFile(event.target.files?.[0]);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    uploadFile(event.dataTransfer.files?.[0]);
  }

  async function copyUrl(url) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        toast('File URL copied to the clipboard.');
        return;
      }
    } catch {
      // Fall through to the manual fallback below.
    }
    window.prompt('Copy this file URL:', url);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.delete(`/admin/media/${deleteTarget.id}`);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast(`${deleteTarget.file_name} was deleted from storage and the library.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      toast(deleteError.message || 'Could not delete this file.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.file_type !== filter) return false;
      if (search && !item.file_name.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [items, filter, query]);

  const counts = useMemo(
    () => ({
      all: items.length,
      image: items.filter((item) => item.file_type === 'image').length,
      video: items.filter((item) => item.file_type === 'video').length,
    }),
    [items],
  );

  return (
    <>
      <PageHeader
        title="Media Library"
        description="Upload and manage all images and videos. Files uploaded here can be selected in any image or video field in the admin panel."
      >
        <button type="button" className="btn ghost" onClick={load} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} aria-hidden="true" /> Refresh
        </button>
      </PageHeader>

      <div className="card upload-card">
        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="dropzone-icon">
            {uploading ? (
              <LoaderCircle size={28} className="spin" aria-hidden="true" />
            ) : (
              <UploadCloud size={28} aria-hidden="true" />
            )}
          </div>
          <h2 className="card-title">{uploading ? 'Uploading your file…' : 'Upload an image or video'}</h2>
          <p className="card-desc">
            Drag and drop a file here, or choose a file. Images: JPG, PNG, WebP, GIF up to 10 MB. Videos: MP4 or WebM
            up to 50 MB.
          </p>
          <div className="dropzone-actions">
            <label className="field-inline" htmlFor="media-folder">
              <span>Save in folder</span>
              <select
                id="media-folder"
                className="input"
                value={folder}
                onChange={(event) => setFolder(event.target.value)}
                disabled={uploading}
              >
                {FOLDERS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn primary"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
              ) : (
                <ImagePlus size={16} aria-hidden="true" />
              )}
              {uploading ? 'Uploading…' : 'Choose file & upload'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
            className="visually-hidden"
            onChange={handleFileChange}
            tabIndex={-1}
          />
          {uploading ? (
            <p className="hint">Large videos can take a minute. Keep this tab open until the upload finishes.</p>
          ) : null}
        </div>
      </div>

      <div className="library-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter media by type">
          {[
            ['all', 'All files'],
            ['image', 'Images'],
            ['video', 'Videos'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? 'active' : ''}
              onClick={() => setFilter(value)}
            >
              {label} <span>{counts[value]}</span>
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="input"
            placeholder="Search file name…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search media by file name"
          />
        </div>
      </div>

      {error ? (
        <div className="card">
          <FormError message={error} />
          <button type="button" className="btn primary" onClick={load}>
            Try again
          </button>
        </div>
      ) : loading ? (
        <LoadingBlock label="Loading media library…" />
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={Images} title="Your media library is empty">
            <p>Upload your first image or video using the box above.</p>
          </EmptyAdmin>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyAdmin icon={Search} title="No matching files">
            <p>Try a different search or choose another file type.</p>
          </EmptyAdmin>
        </div>
      ) : (
        <div className="media-lib-grid">
          {filtered.map((item) => (
            <article className="media-card" key={item.id}>
              <div className="media-card-thumb">
                {item.file_type === 'video' ? (
                  <video src={item.public_url} muted playsInline preload="metadata" controls />
                ) : (
                  <img src={item.public_url} alt={item.alt_text || item.file_name} loading="lazy" />
                )}
              </div>
              <div className="media-card-body">
                <div className="media-card-title" title={item.file_name}>
                  {item.file_type === 'video' ? (
                    <Film size={15} aria-hidden="true" />
                  ) : (
                    <ImagePlus size={15} aria-hidden="true" />
                  )}
                  <span>{item.file_name}</span>
                </div>
                <div className="media-card-meta">
                  <Pill tone={item.file_type === 'video' ? 'amber' : 'green'}>{item.file_type}</Pill>
                  <span>{formatBytes(item.size_bytes)}</span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
                <div className="media-card-actions">
                  <button type="button" className="btn ghost sm" onClick={() => copyUrl(item.public_url)}>
                    <Copy size={14} aria-hidden="true" /> Copy URL
                  </button>
                  <a className="btn ghost sm" href={item.public_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} aria-hidden="true" /> Open
                  </a>
                  <button
                    type="button"
                    className="btn danger sm"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.file_name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this file?"
        message={
          deleteTarget
            ? `“${deleteTarget.file_name}” will be removed from storage and the media library. Any page still using this file URL will show a broken image until you replace it. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete file"
        busy={deleting}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
      />
    </>
  );
}
