import { useState } from 'react';
import { KeyRound, LoaderCircle, Save, ShieldCheck, UserRound } from 'lucide-react';
import { adminApi } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Field, FormError, PageHeader, Pill, useToast } from '../ui.jsx';
import { fieldErrorsFrom } from '../utils.js';

export default function AccountSettingsPage() {
  const { profile, setProfile } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [nameError, setNameError] = useState('');
  const [nameFormError, setNameFormError] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFormError, setPasswordFormError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleProfileSave(event) {
    event.preventDefault();
    setNameError('');
    setNameFormError('');
    const name = fullName.trim();
    if (name.length < 2) {
      setNameError('Enter your full name (at least 2 characters).');
      return;
    }
    setSavingName(true);
    try {
      const data = await adminApi.updateProfile(name);
      setProfile(data.profile);
      toast('Profile name updated.');
    } catch (error) {
      setNameFormError(error.message || 'Could not update your profile.');
      setNameError(fieldErrorsFrom(error).full_name || '');
    } finally {
      setSavingName(false);
    }
  }

  async function handlePasswordSave(event) {
    event.preventDefault();
    setPasswordErrors({});
    setPasswordFormError('');

    const nextErrors = {};
    if (!passwords.current) nextErrors.current_password = 'Enter your current password.';
    if (passwords.next.length < 10) nextErrors.new_password = 'Use at least 10 characters.';
    else if (!/[a-z]/.test(passwords.next)) nextErrors.new_password = 'Include at least one lowercase letter.';
    else if (!/[A-Z]/.test(passwords.next)) nextErrors.new_password = 'Include at least one uppercase letter.';
    else if (!/[0-9]/.test(passwords.next)) nextErrors.new_password = 'Include at least one number.';
    if (passwords.confirm !== passwords.next) nextErrors.confirm_password = 'The new passwords do not match.';
    if (passwords.next && passwords.next === passwords.current) {
      nextErrors.new_password = 'Choose a new password that is different from the current one.';
    }
    if (Object.keys(nextErrors).length) {
      setPasswordErrors(nextErrors);
      return;
    }

    setSavingPassword(true);
    try {
      await adminApi.changePassword({
        current_password: passwords.current,
        new_password: passwords.next,
        confirm_password: passwords.confirm,
      });
      setPasswords({ current: '', next: '', confirm: '' });
      toast('Password changed. Use your new password the next time you sign in.');
    } catch (error) {
      setPasswordFormError(error.message || 'Could not change your password.');
      setPasswordErrors(fieldErrorsFrom(error));
    } finally {
      setSavingPassword(false);
    }
  }

  function setPasswordField(key, value) {
    setPasswords((prev) => ({ ...prev, [key]: value }));
    setPasswordErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  return (
    <>
      <PageHeader
        title="Account Settings"
        description="Update the name shown in the admin panel and change your administrator password."
      />

      <div className="account-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                <UserRound size={18} aria-hidden="true" /> Profile
              </h2>
              <p className="card-desc">Your account details for this admin panel.</p>
            </div>
          </div>

          <div className="account-summary">
            <div>
              <span className="summary-label">Email</span>
              <strong>{profile?.email || '—'}</strong>
            </div>
            <div>
              <span className="summary-label">Role</span>
              <strong>
                <Pill tone="green">{profile?.role === 'editor' ? 'Editor' : 'Administrator'}</Pill>
              </strong>
            </div>
            <div>
              <span className="summary-label">Status</span>
              <strong>
                <Pill tone="green">Active</Pill>
              </strong>
            </div>
          </div>

          <form onSubmit={handleProfileSave} noValidate>
            <FormError message={nameFormError} />
            <Field label="Display name" htmlFor="account_name" required error={nameError} hint="Shown in the top bar of the admin panel.">
              <input
                id="account_name"
                className={`input${nameError ? ' invalid' : ''}`}
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setNameError('');
                }}
                maxLength={120}
                disabled={savingName}
              />
            </Field>
            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={savingName}>
                {savingName ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
                {savingName ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                <KeyRound size={18} aria-hidden="true" /> Change password
              </h2>
              <p className="card-desc">Use a strong password that you do not use on any other website.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSave} noValidate>
            <FormError message={passwordFormError} />
            <div className="form-grid">
              <Field label="Current password" htmlFor="pw_current" required full error={passwordErrors.current_password}>
                <input
                  id="pw_current"
                  type="password"
                  autoComplete="current-password"
                  className={`input${passwordErrors.current_password ? ' invalid' : ''}`}
                  value={passwords.current}
                  onChange={(event) => setPasswordField('current', event.target.value)}
                  disabled={savingPassword}
                />
              </Field>
              <Field
                label="New password"
                htmlFor="pw_new"
                required
                error={passwordErrors.new_password}
                hint="At least 10 characters, with uppercase, lowercase and a number."
              >
                <input
                  id="pw_new"
                  type="password"
                  autoComplete="new-password"
                  className={`input${passwordErrors.new_password ? ' invalid' : ''}`}
                  value={passwords.next}
                  onChange={(event) => setPasswordField('next', event.target.value)}
                  disabled={savingPassword}
                />
              </Field>
              <Field label="Confirm new password" htmlFor="pw_confirm" required error={passwordErrors.confirm_password}>
                <input
                  id="pw_confirm"
                  type="password"
                  autoComplete="new-password"
                  className={`input${passwordErrors.confirm_password ? ' invalid' : ''}`}
                  value={passwords.confirm}
                  onChange={(event) => setPasswordField('confirm', event.target.value)}
                  disabled={savingPassword}
                />
              </Field>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={savingPassword}>
                {savingPassword ? (
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck size={15} aria-hidden="true" />
                )}
                {savingPassword ? 'Updating…' : 'Update password'}
              </button>
            </div>
          </form>
        </section>
      </div>

      <div className="info-banner" style={{ marginTop: 18 }}>
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          <strong>Security tip:</strong> After changing your password, sign out and sign in again with the new password
          to confirm it works. Never share your login with anyone.
        </p>
      </div>
    </>
  );
}
