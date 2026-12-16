import { useEffect, useState } from 'react';
import { ExternalLink, LoaderCircle, Phone, Plus, Save, Trash2 } from 'lucide-react';
import { useSingleton } from '../hooks.js';
import { Field, FormError, LoadingBlock, PageHeader, useToast } from '../ui.jsx';
import { fieldErrorsFrom, publicUrl } from '../utils.js';

const EMPTY = { phones: [], address: '', maps_url: '', email: '' };

export default function ContactDetailsPage() {
  const { item, loading, loadError, reload, save } = useSingleton('/admin/contact-details');
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setForm({
      phones: Array.isArray(item.phones) ? item.phones.map((phone) => ({ ...phone })) : [],
      address: item.address || '',
      maps_url: item.maps_url || '',
      email: item.email || '',
    });
  }, [item]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updatePhone(index, key, value) {
    setForm((prev) => ({
      ...prev,
      phones: prev.phones.map((phone, phoneIndex) => (phoneIndex === index ? { ...phone, [key]: value } : phone)),
    }));
    setErrors((prev) => ({ ...prev, phones: undefined }));
  }

  function addPhone() {
    if (form.phones.length >= 12) {
      toast('You can add up to 12 phone numbers.', 'error');
      return;
    }
    setField('phones', [...form.phones, { label: '', number: '' }]);
  }

  function removePhone(index) {
    setField(
      'phones',
      form.phones.filter((_, phoneIndex) => phoneIndex !== index),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      await save({
        phones: form.phones.map((phone) => ({ label: phone.label.trim(), number: phone.number.trim() })),
        address: form.address,
        maps_url: form.maps_url,
        email: form.email,
      });
      toast('Contact details saved. Call buttons on the public website are updated.');
    } catch (error) {
      setFormError(error.message || 'Could not save contact details.');
      setErrors(fieldErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading contact details…" />;
  if (loadError) {
    return (
      <>
        <PageHeader title="Contact Details" description="Phone numbers, clinic address, Google Maps link and email." />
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
        title="Contact Details"
        description="Manage the phone numbers, clinic address, Google Maps link and email shown in the Contact section, home page and footer."
      >
        <a className="btn ghost" href={publicUrl('/contact')} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> View public page
        </a>
      </PageHeader>

      <form onSubmit={handleSubmit} className="stack" noValidate>
        <FormError message={formError} />

        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Phone numbers</h2>
              <p className="card-desc">
                Each phone number appears as a card with a call button. The button uses a <code>tel:</code> link, which
                opens the phone dialer on mobile devices.
              </p>
            </div>
            <button type="button" className="btn ghost sm" onClick={addPhone}>
              <Plus size={15} aria-hidden="true" /> Add phone number
            </button>
          </div>

          {errors.phones ? <div className="error-text" style={{ marginBottom: 10 }}>{errors.phones}</div> : null}

          {form.phones.length === 0 ? (
            <p className="hint">No phone numbers yet. Add at least one so visitors can call the clinic.</p>
          ) : (
            <div className="repeat-list">
              {form.phones.map((phone, index) => (
                <div className="repeat-row phone-row" key={index}>
                  <Field label="Label / name" htmlFor={`phone-label-${index}`} error={errors[`phones.${index}.label`]}>
                    <input
                      id={`phone-label-${index}`}
                      className="input"
                      value={phone.label}
                      onChange={(event) => updatePhone(index, 'label', event.target.value)}
                      maxLength={100}
                      placeholder="Reception / Dr. Name"
                    />
                  </Field>
                  <Field
                    label="Phone number"
                    htmlFor={`phone-number-${index}`}
                    error={errors[`phones.${index}.number`]}
                    hint="Include the country code, for example +916386491513."
                  >
                    <input
                      id={`phone-number-${index}`}
                      className="input"
                      type="tel"
                      value={phone.number}
                      onChange={(event) => updatePhone(index, 'number', event.target.value)}
                      maxLength={30}
                      placeholder="+91..."
                    />
                  </Field>
                  <button
                    type="button"
                    className="icon-btn danger-icon"
                    onClick={() => removePhone(index)}
                    aria-label={`Remove phone number ${index + 1}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Address and directions</h2>
          <p className="card-desc">Shown on the Contact page, contact cards and in the footer.</p>
          <div className="form-grid">
            <Field label="Clinic address" htmlFor="ct_address" full error={errors.address}>
              <textarea
                id="ct_address"
                className={`input${errors.address ? ' invalid' : ''}`}
                rows={2}
                value={form.address}
                onChange={(event) => setField('address', event.target.value)}
                maxLength={800}
              />
            </Field>
            <Field
              label="Google Maps link"
              htmlFor="ct_maps"
              full
              error={errors.maps_url}
              hint="Paste the full link starting with https://."
            >
              <input
                id="ct_maps"
                className={`input${errors.maps_url ? ' invalid' : ''}`}
                value={form.maps_url}
                onChange={(event) => setField('maps_url', event.target.value)}
                maxLength={2048}
                placeholder="https://maps.app.goo.gl/..."
              />
            </Field>
            <Field label="Email address (optional)" htmlFor="ct_email" error={errors.email} hint="Leave empty to hide the email card.">
              <input
                id="ct_email"
                type="email"
                className={`input${errors.email ? ' invalid' : ''}`}
                value={form.email}
                onChange={(event) => setField('email', event.target.value)}
                maxLength={254}
                placeholder="clinic@example.com"
              />
            </Field>
          </div>
        </div>

        <div className="save-bar">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save contact details'}
          </button>
        </div>
      </form>
    </>
  );
}
