import { useEffect, useState } from 'react';
import { LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import { useSingleton } from '../hooks.js';
import MediaField from '../components/MediaField.jsx';
import { Field, FormError, LoadingBlock, PageHeader, useToast } from '../ui.jsx';
import { fieldErrorsFrom } from '../utils.js';

const EMPTY = {
  headline: '',
  description: '',
  image_url: '',
  primary_cta_label: '',
  primary_cta_url: '',
  secondary_cta_label: '',
  secondary_cta_url: '',
  stats: [],
  focus_title: '',
  focus_description: '',
  focus_areas: [],
};

export default function HomePageEditor() {
  const { item, loading, loadError, reload, save } = useSingleton('/admin/hero-content');
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [focusText, setFocusText] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setForm({
      headline: item.headline || '',
      description: item.description || '',
      image_url: item.image_url || '',
      primary_cta_label: item.primary_cta_label || '',
      primary_cta_url: item.primary_cta_url || '',
      secondary_cta_label: item.secondary_cta_label || '',
      secondary_cta_url: item.secondary_cta_url || '',
      stats: Array.isArray(item.stats) ? item.stats : [],
      focus_title: item.focus_title || '',
      focus_description: item.focus_description || '',
      focus_areas: Array.isArray(item.focus_areas) ? item.focus_areas : [],
    });
    setFocusText((Array.isArray(item.focus_areas) ? item.focus_areas : []).join('\n'));
  }, [item]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updateStat(index, key, value) {
    setForm((prev) => ({
      ...prev,
      stats: prev.stats.map((stat, statIndex) => (statIndex === index ? { ...stat, [key]: value } : stat)),
    }));
    setErrors((prev) => ({ ...prev, stats: undefined }));
  }

  function addStat() {
    if (form.stats.length >= 6) {
      toast('You can add up to 6 statistics.', 'error');
      return;
    }
    setField('stats', [...form.stats, { value: '', label: '' }]);
  }

  function removeStat(index) {
    setField(
      'stats',
      form.stats.filter((_, statIndex) => statIndex !== index),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    const payload = {
      ...form,
      stats: form.stats.map((stat) => ({ value: stat.value.trim(), label: stat.label.trim() })),
      focus_areas: focusText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };
    try {
      const saved = await save(payload);
      setFocusText((saved.focus_areas || []).join('\n'));
      toast('Home page saved. The public home page is updated.');
    } catch (error) {
      setFormError(error.message || 'Could not save the home page.');
      setErrors(fieldErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading home page content…" />;
  if (loadError) {
    return (
      <>
        <PageHeader title="Home Page" description="Hero banner, buttons, statistics and focus areas." />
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
        title="Home Page"
        description="Edit the hero banner, buttons, experience statistics and the conditions shown on the home page."
      />

      <form onSubmit={handleSubmit} className="stack" noValidate>
        <FormError message={formError} />

        <div className="card">
          <h2 className="card-title">Hero banner</h2>
          <p className="card-desc">The first thing visitors see at the top of the home page.</p>
          <div className="form-grid">
            <Field label="Main headline" htmlFor="headline" required full error={errors.headline}>
              <input
                id="headline"
                className={`input${errors.headline ? ' invalid' : ''}`}
                value={form.headline}
                onChange={(event) => setField('headline', event.target.value)}
                maxLength={180}
              />
            </Field>

            <Field
              label="Hero description"
              htmlFor="description"
              hint="Write in English, Hindi or both. Line breaks are kept on the website."
              required
              full
              error={errors.description}
            >
              <textarea
                id="description"
                className={`input${errors.description ? ' invalid' : ''}`}
                rows={4}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={1500}
              />
            </Field>

            <div className="full">
              <MediaField
                label="Hero banner image"
                hint="A real clinic photo works best (portrait or square crop, up to 10 MB). If empty, the site shows a designed placeholder."
                value={form.image_url}
                onChange={(value) => setField('image_url', value)}
                type="image"
                folder="hero"
                error={errors.image_url}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Hero buttons</h2>
          <p className="card-desc">Leave both fields of a button empty to hide it.</p>
          <div className="form-grid">
            <Field label="Primary button label" htmlFor="primary_cta_label" error={errors.primary_cta_label}>
              <input
                id="primary_cta_label"
                className="input"
                value={form.primary_cta_label}
                onChange={(event) => setField('primary_cta_label', event.target.value)}
                maxLength={60}
                placeholder="Call to book"
              />
            </Field>
            <Field
              label="Primary button link"
              htmlFor="primary_cta_url"
              hint="Examples: tel:+916386491513, /contact, /clinics, https://..."
              error={errors.primary_cta_url}
            >
              <input
                id="primary_cta_url"
                className={`input${errors.primary_cta_url ? ' invalid' : ''}`}
                value={form.primary_cta_url}
                onChange={(event) => setField('primary_cta_url', event.target.value)}
                maxLength={2048}
                placeholder="tel:+916386491513"
              />
            </Field>
            <Field label="Secondary button label" htmlFor="secondary_cta_label" error={errors.secondary_cta_label}>
              <input
                id="secondary_cta_label"
                className="input"
                value={form.secondary_cta_label}
                onChange={(event) => setField('secondary_cta_label', event.target.value)}
                maxLength={60}
                placeholder="Our clinics"
              />
            </Field>
            <Field
              label="Secondary button link"
              htmlFor="secondary_cta_url"
              hint="Examples: /about, /specialists, /clinics, https://..."
              error={errors.secondary_cta_url}
            >
              <input
                id="secondary_cta_url"
                className={`input${errors.secondary_cta_url ? ' invalid' : ''}`}
                value={form.secondary_cta_url}
                onChange={(event) => setField('secondary_cta_url', event.target.value)}
                maxLength={2048}
                placeholder="/clinics"
              />
            </Field>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Experience statistics</h2>
              <p className="card-desc">Short number and label pairs shown in glass cards under the hero text.</p>
            </div>
            <button type="button" className="btn ghost sm" onClick={addStat}>
              <Plus size={15} aria-hidden="true" /> Add statistic
            </button>
          </div>
          {errors.stats ? <div className="error-text" style={{ marginBottom: 10 }}>{errors.stats}</div> : null}
          {form.stats.length === 0 ? (
            <p className="hint">No statistics yet. Add one if you want to show experience or patient counts.</p>
          ) : (
            <div className="repeat-list">
              {form.stats.map((stat, index) => (
                <div className="repeat-row" key={index}>
                  <Field label="Value" htmlFor={`stat-value-${index}`} error={errors[`stats.${index}.value`]}>
                    <input
                      id={`stat-value-${index}`}
                      className="input"
                      value={stat.value}
                      onChange={(event) => updateStat(index, 'value', event.target.value)}
                      maxLength={20}
                      placeholder="8+"
                    />
                  </Field>
                  <Field label="Label" htmlFor={`stat-label-${index}`} error={errors[`stats.${index}.label`]}>
                    <input
                      id={`stat-label-${index}`}
                      className="input"
                      value={stat.label}
                      onChange={(event) => updateStat(index, 'label', event.target.value)}
                      maxLength={80}
                      placeholder="Years of experience"
                    />
                  </Field>
                  <button
                    type="button"
                    className="icon-btn danger-icon"
                    onClick={() => removeStat(index)}
                    aria-label={`Remove statistic ${index + 1}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Focus areas / conditions</h2>
          <p className="card-desc">
            Shown as glass chips on the home page. Only list conditions your clinic is qualified and approved to
            discuss.
          </p>
          <div className="form-grid">
            <Field label="Section title" htmlFor="focus_title" error={errors.focus_title} full>
              <input
                id="focus_title"
                className="input"
                value={form.focus_title}
                onChange={(event) => setField('focus_title', event.target.value)}
                maxLength={180}
              />
            </Field>
            <Field label="Section description" htmlFor="focus_description" error={errors.focus_description} full>
              <textarea
                id="focus_description"
                className="input"
                rows={3}
                value={form.focus_description}
                onChange={(event) => setField('focus_description', event.target.value)}
                maxLength={1500}
              />
            </Field>
            <Field
              label="Focus area chips"
              htmlFor="focus_areas"
              hint="One item per line. These appear in order. Remove a line to hide that chip."
              error={errors.focus_areas}
              full
            >
              <textarea
                id="focus_areas"
                className="input"
                rows={8}
                value={focusText}
                onChange={(event) => setFocusText(event.target.value)}
              />
            </Field>
          </div>
        </div>

        <div className="save-bar">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save home page'}
          </button>
        </div>
      </form>
    </>
  );
}
