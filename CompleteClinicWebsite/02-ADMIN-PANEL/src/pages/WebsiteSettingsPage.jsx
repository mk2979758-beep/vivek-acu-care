import { useEffect, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { useSingleton } from '../hooks.js';
import MediaField from '../components/MediaField.jsx';
import { Field, FormError, LoadingBlock, PageHeader, useToast } from '../ui.jsx';
import { fieldErrorsFrom, previewUrl } from '../utils.js';

const EMPTY = { clinic_name: '', clinic_name_hi: '', location_line: '', logo_url: '' };

export default function WebsiteSettingsPage() {
  const { item, loading, loadError, reload, save } = useSingleton('/admin/site-settings');
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setForm({
        clinic_name: item.clinic_name || '',
        clinic_name_hi: item.clinic_name_hi || '',
        location_line: item.location_line || '',
        logo_url: item.logo_url || '',
      });
    }
  }, [item]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      await save(form);
      toast('Website settings saved. The public website is updated.');
    } catch (error) {
      setFormError(error.message || 'Could not save website settings.');
      setErrors(fieldErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading website settings…" />;
  if (loadError) {
    return (
      <>
        <PageHeader title="Website Settings" description="Clinic name, location line and logo used across the website." />
        <div className="card">
          <FormError message={loadError} />
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Website Settings"
        description="Clinic name, top bar text and logo. These appear at the top of every public page and in the footer."
      />

      <form onSubmit={handleSubmit} className="stack" noValidate>
        <FormError message={formError} />

        <div className="card">
          <h2 className="card-title">Clinic identity</h2>
          <p className="card-desc">Shown in the top bar, footer and browser title.</p>
          <div className="form-grid">
            <Field label="Clinic name (English)" htmlFor="clinic_name" required error={errors.clinic_name}>
              <input
                id="clinic_name"
                className={`input${errors.clinic_name ? ' invalid' : ''}`}
                value={form.clinic_name}
                onChange={(event) => setField('clinic_name', event.target.value)}
                maxLength={160}
              />
            </Field>

            <Field
              label="Top bar name (Hindi)"
              htmlFor="clinic_name_hi"
              hint="Main name in the green bar at the top. If empty, the English clinic name is used."
              error={errors.clinic_name_hi}
            >
              <input
                id="clinic_name_hi"
                className={`input${errors.clinic_name_hi ? ' invalid' : ''}`}
                value={form.clinic_name_hi}
                onChange={(event) => setField('clinic_name_hi', event.target.value)}
                maxLength={200}
              />
            </Field>

            <Field
              label="Top bar location line"
              htmlFor="location_line"
              hint="Small line under the clinic name, for example the cities you serve."
              full
              error={errors.location_line}
            >
              <input
                id="location_line"
                className={`input${errors.location_line ? ' invalid' : ''}`}
                value={form.location_line}
                onChange={(event) => setField('location_line', event.target.value)}
                maxLength={200}
              />
            </Field>

            <div className="full">
              <MediaField
                label="Clinic logo"
                hint="Square image works best. If empty, the built-in leaf logo is used."
                value={form.logo_url}
                onChange={(value) => setField('logo_url', value)}
                type="image"
                folder="branding"
                error={errors.logo_url}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Top bar preview</h2>
          <p className="card-desc">A quick preview of how the top bar will look.</p>
          <div className="settings-preview">
            <img src={previewUrl(form.logo_url || '/images/logo.svg')} alt="" className="preview-logo" />
            <div>
              <strong>{form.clinic_name_hi || form.clinic_name || 'Clinic name'}</strong>
              {form.location_line ? <small>{form.location_line}</small> : null}
            </div>
          </div>
        </div>

        <div className="save-bar">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save website settings'}
          </button>
        </div>
      </form>
    </>
  );
}
