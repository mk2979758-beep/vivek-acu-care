import { useEffect, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { useSingleton } from '../hooks.js';
import MediaField from '../components/MediaField.jsx';
import { Field, FormError, LoadingBlock, PageHeader, useToast } from '../ui.jsx';
import { fieldErrorsFrom } from '../utils.js';

const EMPTY = {
  heading: '',
  introduction: '',
  therapy_heading: '',
  therapy_description: '',
  therapy_image_url: '',
  clinic_details: '',
  image_url: '',
  image_caption: '',
};

export default function AboutClinicPage() {
  const { item, loading, loadError, reload, save } = useSingleton('/admin/clinic-information');
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setForm(
      Object.fromEntries(Object.keys(EMPTY).map((key) => [key, item[key] || ''])),
    );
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
      toast('About clinic content saved. The public About page is updated.');
    } catch (error) {
      setFormError(error.message || 'Could not save the About clinic page.');
      setErrors(fieldErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading About clinic content…" />;
  if (loadError) {
    return (
      <>
        <PageHeader title="About Clinic" description="Clinic introduction, therapy information and images." />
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
        title="About Clinic"
        description="Edit the clinic introduction, therapy information, clinic details and images shown on the home page and About page."
      />

      <form onSubmit={handleSubmit} className="stack" noValidate>
        <FormError message={formError} />

        <div className="card">
          <h2 className="card-title">Clinic introduction</h2>
          <p className="card-desc">Used as the About page heading and introduction, and in the home page preview.</p>
          <div className="form-grid">
            <Field label="Section heading" htmlFor="about_heading" required full error={errors.heading}>
              <input
                id="about_heading"
                className={`input${errors.heading ? ' invalid' : ''}`}
                value={form.heading}
                onChange={(event) => setField('heading', event.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Introduction" htmlFor="introduction" required full error={errors.introduction}>
              <textarea
                id="introduction"
                className={`input${errors.introduction ? ' invalid' : ''}`}
                rows={4}
                value={form.introduction}
                onChange={(event) => setField('introduction', event.target.value)}
                maxLength={5000}
              />
            </Field>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Therapy information</h2>
          <p className="card-desc">Explain the clinic&apos;s approach in clear, approved language.</p>
          <div className="form-grid">
            <Field label="Therapy heading" htmlFor="therapy_heading" required error={errors.therapy_heading}>
              <input
                id="therapy_heading"
                className={`input${errors.therapy_heading ? ' invalid' : ''}`}
                value={form.therapy_heading}
                onChange={(event) => setField('therapy_heading', event.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Image caption" htmlFor="image_caption" error={errors.image_caption}>
              <input
                id="image_caption"
                className="input"
                value={form.image_caption}
                onChange={(event) => setField('image_caption', event.target.value)}
                maxLength={250}
                placeholder="Caption shown under the clinic image"
              />
            </Field>
            <Field label="Therapy description" htmlFor="therapy_description" required full error={errors.therapy_description}>
              <textarea
                id="therapy_description"
                className={`input${errors.therapy_description ? ' invalid' : ''}`}
                rows={4}
                value={form.therapy_description}
                onChange={(event) => setField('therapy_description', event.target.value)}
                maxLength={6000}
              />
            </Field>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Clinic details and images</h2>
          <p className="card-desc">Add details about the clinic, team experience and what visitors should expect.</p>
          <div className="form-grid">
            <Field label="Clinic details" htmlFor="clinic_details" required full error={errors.clinic_details}>
              <textarea
                id="clinic_details"
                className={`input${errors.clinic_details ? ' invalid' : ''}`}
                rows={4}
                value={form.clinic_details}
                onChange={(event) => setField('clinic_details', event.target.value)}
                maxLength={6000}
              />
            </Field>
            <div className="full">
              <MediaField
                label="Main clinic image"
                hint="Shown on the About page and in the home page About preview. Leave empty to show a placeholder."
                value={form.image_url}
                onChange={(value) => setField('image_url', value)}
                type="image"
                folder="about"
                error={errors.image_url}
              />
            </div>
            <div className="full">
              <MediaField
                label="Therapy image"
                hint="Used in the About page therapy section. If empty, the main clinic image is shown instead."
                value={form.therapy_image_url}
                onChange={(value) => setField('therapy_image_url', value)}
                type="image"
                folder="about"
                error={errors.therapy_image_url}
              />
            </div>
          </div>
        </div>

        <div className="save-bar">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save About clinic'}
          </button>
        </div>
      </form>
    </>
  );
}
