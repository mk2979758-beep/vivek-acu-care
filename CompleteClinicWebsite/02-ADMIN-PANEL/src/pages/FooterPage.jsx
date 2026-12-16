import { useEffect, useState } from 'react';
import { LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import { useSingleton } from '../hooks.js';
import { Field, FormError, LoadingBlock, PageHeader, useToast } from '../ui.jsx';
import { fieldErrorsFrom } from '../utils.js';

const EMPTY = { description: '', links: [], copyright_text: '' };

export default function FooterPage() {
  const { item, loading, loadError, reload, save } = useSingleton('/admin/footer-content');
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setForm({
      description: item.description || '',
      links: Array.isArray(item.links) ? item.links.map((link) => ({ ...link })) : [],
      copyright_text: item.copyright_text || '',
    });
  }, [item]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updateLink(index, key, value) {
    setForm((prev) => ({
      ...prev,
      links: prev.links.map((link, linkIndex) => (linkIndex === index ? { ...link, [key]: value } : link)),
    }));
    setErrors((prev) => ({ ...prev, links: undefined }));
  }

  function addLink() {
    if (form.links.length >= 20) {
      toast('You can add up to 20 footer links.', 'error');
      return;
    }
    setField('links', [...form.links, { label: '', href: '' }]);
  }

  function removeLink(index) {
    setField(
      'links',
      form.links.filter((_, linkIndex) => linkIndex !== index),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      await save({
        description: form.description,
        links: form.links.map((link) => ({ label: link.label.trim(), href: link.href.trim() })),
        copyright_text: form.copyright_text,
      });
      toast('Footer saved. The public website footer is updated.');
    } catch (error) {
      setFormError(error.message || 'Could not save the footer.');
      setErrors(fieldErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading footer content…" />;
  if (loadError) {
    return (
      <>
        <PageHeader title="Footer" description="Footer description, navigation links and copyright text." />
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
        title="Footer"
        description="Edit the footer shown at the bottom of every public page. The clinic name, contact numbers and address in the footer come from Website Settings and Contact Details."
      />

      <form onSubmit={handleSubmit} className="stack" noValidate>
        <FormError message={formError} />

        <div className="card">
          <h2 className="card-title">Footer description and copyright</h2>
          <p className="card-desc">Keep the description short and accurate.</p>
          <div className="form-grid">
            <Field label="Footer description" htmlFor="ft_description" full error={errors.description}>
              <textarea
                id="ft_description"
                className={`input${errors.description ? ' invalid' : ''}`}
                rows={3}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={2000}
              />
            </Field>
            <Field label="Copyright text" htmlFor="ft_copyright" required full error={errors.copyright_text}>
              <input
                id="ft_copyright"
                className={`input${errors.copyright_text ? ' invalid' : ''}`}
                value={form.copyright_text}
                onChange={(event) => setField('copyright_text', event.target.value)}
                maxLength={400}
              />
            </Field>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Footer navigation links</h2>
              <p className="card-desc">
                Use page paths such as <code>/about</code>, a full <code>https://</code> link, <code>mailto:</code> or{' '}
                <code>tel:</code>. Section links such as <code>/#contact</code> also work.
              </p>
            </div>
            <button type="button" className="btn ghost sm" onClick={addLink}>
              <Plus size={15} aria-hidden="true" /> Add link
            </button>
          </div>

          {errors.links ? <div className="error-text" style={{ marginBottom: 10 }}>{errors.links}</div> : null}

          {form.links.length === 0 ? (
            <p className="hint">No footer links yet. Add links so visitors can move around the website.</p>
          ) : (
            <div className="repeat-list">
              {form.links.map((link, index) => (
                <div className="repeat-row link-row" key={index}>
                  <Field label="Label" htmlFor={`link-label-${index}`} error={errors[`links.${index}.label`]}>
                    <input
                      id={`link-label-${index}`}
                      className="input"
                      value={link.label}
                      onChange={(event) => updateLink(index, 'label', event.target.value)}
                      maxLength={80}
                      placeholder="About Our Clinic"
                    />
                  </Field>
                  <Field label="Link" htmlFor={`link-href-${index}`} error={errors[`links.${index}.href`]}>
                    <input
                      id={`link-href-${index}`}
                      className="input"
                      value={link.href}
                      onChange={(event) => updateLink(index, 'href', event.target.value)}
                      maxLength={2048}
                      placeholder="/about"
                    />
                  </Field>
                  <button
                    type="button"
                    className="icon-btn danger-icon"
                    onClick={() => removeLink(index)}
                    aria-label={`Remove link ${index + 1}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="save-bar">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save footer'}
          </button>
        </div>
      </form>
    </>
  );
}
