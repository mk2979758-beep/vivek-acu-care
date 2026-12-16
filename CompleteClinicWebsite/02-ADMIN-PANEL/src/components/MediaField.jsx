import { useEffect, useRef, useState } from 'react';
import { Film, ImagePlus, Images, LoaderCircle, UploadCloud, X } from 'lucide-react';
import { adminApi } from '../api.js';
import { formatBytes, previewUrl } from '../utils.js';
import { Field, Modal, useToast } from '../ui.jsx';

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const VIDEO_ACCEPT = 'video/mp4,video/webm';

function MediaPicker({ open, onClose, type, onSelect }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    adminApi
      .get('/admin/media')
      .then((data) => {
        if (active) setItems((data.items || []).filter((item) => item.file_type === type));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Could not load the media library.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, type]);

  return (
    <Modal open={open} onClose={onClose} title={`Choose ${type === 'video' ? 'a video' : 'an image'}`} size="wide">
      {loading ? (
        <div className="loading-block">
          <LoaderCircle size={22} className="spin" aria-hidden="true" /> Loading library…
        </div>
      ) : error ? (
        <div className="form-error">
          <span>{error}</span>
        </div>
      ) : items.length === 0 ? (
        <div className="empty">
          <h3>No {type === 'video' ? 'videos' : 'images'} in the library yet</h3>
          <p>Upload a file with the Upload button, then choose it here next time.</p>
        </div>
      ) : (
        <div className="media-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="media-tile"
              onClick={() => onSelect(item.public_url)}
            >
              <div className="thumb">
                {item.file_type === 'video' ? (
                  <video src={item.public_url} muted playsInline preload="metadata" />
                ) : (
                  <img src={item.public_url} alt={item.alt_text || item.file_name} loading="lazy" />
                )}
              </div>
              <div className="name" title={item.file_name}>
                {item.file_name}
              </div>
              <div className="meta">{formatBytes(item.size_bytes)}</div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

/**
 * URL + upload + media-library picker for one image or video field.
 */
export default function MediaField({
  label = 'Image',
  value = '',
  onChange,
  type = 'image',
  folder = 'general',
  hint,
  error,
  required = false,
}) {
  const toast = useToast();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setPreviewFailed(false);
  }, [value]);

  const isVideo = type === 'video';
  const maxMb = isVideo ? 50 : 10;

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const allowed = isVideo ? ['video/mp4', 'video/webm'] : ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      toast(isVideo ? 'Choose an MP4 or WebM video.' : 'Choose a JPG, PNG, WebP or GIF image.', 'error');
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      toast(`This file is larger than ${maxMb} MB. Please choose a smaller file.`, 'error');
      return;
    }

    setUploading(true);
    try {
      const data = await adminApi.upload(file, folder);
      onChange(data.item.public_url);
      toast(`${isVideo ? 'Video' : 'Image'} uploaded. Save the form to publish this change.`);
    } catch (uploadError) {
      toast(uploadError.message || 'Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Field
      label={label}
      hint={hint || (isVideo ? 'MP4 or WebM, up to 50 MB. For best results use a compressed 720p or 1080p video.' : 'JPG, PNG, WebP or GIF, up to 10 MB.')}
      error={error}
      required={required}
    >
      <div className="media-field">
        {value ? (
          <div className="media-preview">
            {previewFailed ? (
              <span className="media-missing">Preview not available for this URL</span>
            ) : isVideo ? (
              <video
                src={previewUrl(value)}
                controls
                muted
                playsInline
                preload="metadata"
                onError={() => setPreviewFailed(true)}
              />
            ) : (
              <img src={previewUrl(value)} alt="" onError={() => setPreviewFailed(true)} />
            )}
          </div>
        ) : (
          <div className="media-placeholder">
            {isVideo ? <Film size={22} aria-hidden="true" /> : <ImagePlus size={22} aria-hidden="true" />}
            <span>No {isVideo ? 'video' : 'image'} selected</span>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept={isVideo ? VIDEO_ACCEPT : IMAGE_ACCEPT}
          className="visually-hidden"
          onChange={handleFile}
          tabIndex={-1}
        />

        <div className="media-actions">
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <UploadCloud size={15} aria-hidden="true" />}
            {uploading ? 'Uploading…' : value ? 'Replace file' : 'Upload file'}
          </button>
          <button type="button" className="btn ghost sm" onClick={() => setPickerOpen(true)} disabled={uploading}>
            <Images size={15} aria-hidden="true" /> Library
          </button>
          {value ? (
            <button type="button" className="btn ghost sm" onClick={() => onChange('')} disabled={uploading}>
              <X size={15} aria-hidden="true" /> Clear
            </button>
          ) : null}
        </div>

        <input
          className="input"
          type="text"
          inputMode="url"
          placeholder={isVideo ? 'Upload a video or paste its URL' : 'Upload an image or paste a URL / path'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${label} URL`}
        />
        {uploading ? (
          <div className="hint">Please keep this tab open until the upload finishes.</div>
        ) : null}

        <MediaPicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          type={type}
          onSelect={(url) => {
            onChange(url);
            setPickerOpen(false);
          }}
        />
      </div>
    </Field>
  );
}
