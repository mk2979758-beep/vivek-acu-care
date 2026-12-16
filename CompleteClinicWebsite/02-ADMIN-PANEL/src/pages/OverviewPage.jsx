import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Circle,
  ExternalLink,
  HeartHandshake,
  Home,
  Images,
  MapPin,
  Pill,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';
import { adminApi } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../ui.jsx';
import { formatBytes, publicUrl } from '../utils.js';

const ENDPOINTS = [
  ['specialists', '/admin/specialists'],
  ['branches', '/admin/branches'],
  ['medicines', '/admin/medicines'],
  ['patients', '/admin/happy-patients'],
  ['notifications', '/admin/notifications'],
  ['media', '/admin/media'],
  ['contact', '/admin/contact-details'],
  ['hero', '/admin/hero-content'],
  ['about', '/admin/clinic-information'],
];

function extract(result, key, fallback) {
  if (result.status !== 'fulfilled') return fallback;
  return result.value?.[key] ?? fallback;
}

export default function OverviewPage() {
  const { profile } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (showToast = false) => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled(ENDPOINTS.map(([, path]) => adminApi.get(path)));
      const next = {};
      ENDPOINTS.forEach(([key], index) => {
        const result = results[index];
        if (key === 'contact' || key === 'hero' || key === 'about') {
          next[key] = extract(result, 'item', null);
        } else {
          next[key] = extract(result, 'items', []);
        }
      });
      const loadedCount = results.filter((result) => result.status === 'fulfilled').length;
      if (loadedCount === 0) {
        const firstError = results.find((result) => result.status === 'rejected');
        throw new Error(firstError?.reason?.message || 'Could not load the dashboard.');
      }
      setData(next);
      if (showToast) toast('Overview refreshed.');
    } catch (loadError) {
      setError(loadError.message || 'Could not load the overview.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    if (!data) return [];
    const countPublished = (list) => list.filter((item) => item.status === 'published').length;
    return [
      {
        label: 'Specialists',
        value: countPublished(data.specialists),
        hint: `${data.specialists.length} total · published`,
        icon: Stethoscope,
      },
      {
        label: 'Clinics',
        value: countPublished(data.branches),
        hint: `${data.branches.length} total · published`,
        icon: MapPin,
      },
      {
        label: 'Medicines',
        value: countPublished(data.medicines),
        hint: `${data.medicines.length} total · published`,
        icon: Pill,
      },
      {
        label: 'Happy Patients',
        value: countPublished(data.patients),
        hint: `${data.patients.length} total video reviews`,
        icon: HeartHandshake,
      },
      {
        label: 'Active notices',
        value: data.notifications.filter((item) => item.state === 'active').length,
        hint: `${data.notifications.length} total · includes drafts`,
        icon: Bell,
      },
      {
        label: 'Media files',
        value: data.media.length,
        hint: 'Images and videos in storage',
        icon: Images,
      },
    ];
  }, [data]);

  const checklist = useMemo(() => {
    if (!data) return [];
    const hasPhones = (data.contact?.phones || []).length > 0;
    const hasPublishedBranch = data.branches.some(
      (branch) => branch.status === 'published' && (branch.timings || []).length === 7,
    );
    const hasSpecialist = data.specialists.some((item) => item.status === 'published');
    const hasHeroImage = Boolean(data.hero?.image_url);
    const hasPublishedMedicine = data.medicines.some((item) => item.status === 'published');
    const hasPublishedStory = data.patients.some((item) => item.status === 'published');
    const hasNotice = data.notifications.some((item) => item.state === 'active' || item.state === 'scheduled');

    return [
      {
        done: hasPhones,
        title: 'Add at least one contact phone number',
        text: 'Visitors use these buttons to open their phone dialer.',
        to: '/contact-details',
        optional: false,
      },
      {
        done: hasPublishedBranch,
        title: 'Publish a clinic with all 7 days of timings',
        text: 'Add the address, map link and weekly hours for every branch.',
        to: '/clinics',
        optional: false,
      },
      {
        done: hasSpecialist,
        title: 'Publish your specialist profiles',
        text: 'Add a photo, qualification, specialization and experience.',
        to: '/specialists',
        optional: false,
      },
      {
        done: hasHeroImage,
        title: 'Upload a real clinic photo for the home page',
        text: 'The home page shows a designed placeholder until a photo is added.',
        to: '/home-page',
        optional: false,
      },
      {
        done: hasPublishedMedicine,
        title: 'Review medicine information',
        text: 'Publish only instructions supplied and approved by the clinic.',
        to: '/medicines',
        optional: true,
      },
      {
        done: hasNotice,
        title: 'Add a notification (optional)',
        text: 'Schedule a notice with a start and end date. Expired notices hide automatically.',
        to: '/notifications',
        optional: true,
      },
      {
        done: hasPublishedStory,
        title: 'Add real patient videos with consent (optional)',
        text: 'Never publish a testimonial without the patient’s consent.',
        to: '/happy-patients',
        optional: true,
      },
    ];
  }, [data]);

  const requiredLeft = checklist.filter((item) => !item.optional && !item.done).length;

  if (loading && !data) {
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">Overview</h1>
            <p className="page-desc">Loading the latest website content…</p>
          </div>
        </div>
        <div className="card loading-block">
          <RefreshCw size={20} className="spin" aria-hidden="true" /> Loading dashboard…
        </div>
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">Overview</h1>
            <p className="page-desc">A snapshot of the public website and its content.</p>
          </div>
        </div>
        <div className="form-error" role="alert">
          <span>{error}</span>
        </div>
        <button type="button" className="btn primary" onClick={() => load()}>
          <RefreshCw size={15} aria-hidden="true" /> Try again
        </button>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-desc">
            Welcome back, {profile?.full_name || 'Administrator'}. Here is the current state of the public website.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn ghost" onClick={() => load(true)} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} aria-hidden="true" /> Refresh
          </button>
          <a className="btn primary" href={publicUrl('/')} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" /> View public website
          </a>
        </div>
      </div>

      {error ? (
        <div className="form-error" role="alert">
          <span>Some dashboard data could not be refreshed: {error}</span>
        </div>
      ) : null}

      <div className="stat-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="stat-card" key={stat.label}>
              <div className="stat-top">
                <span className="stat-label">{stat.label}</span>
                <Icon size={18} aria-hidden="true" />
              </div>
              <div className="stat-num">{stat.value}</div>
              <div className="stat-hint">{stat.hint}</div>
            </div>
          );
        })}
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Website setup checklist</h2>
              <p className="card-desc">
                {requiredLeft === 0
                  ? 'All required items are complete. Review the optional items when you are ready.'
                  : `${requiredLeft} required item${requiredLeft === 1 ? '' : 's'} still need attention.`}
              </p>
            </div>
            <span className={`pill ${requiredLeft === 0 ? 'green' : 'amber'}`}>
              {checklist.filter((item) => item.done).length}/{checklist.length} done
            </span>
          </div>

          <div className="checklist">
            {checklist.map((item) => (
              <Link to={item.to} className="check-item" key={item.title}>
                {item.done ? (
                  <CheckCircle2 size={19} className="check-done" aria-hidden="true" />
                ) : (
                  <Circle size={19} className={item.optional ? 'check-optional' : 'check-todo'} aria-hidden="true" />
                )}
                <span>
                  <strong>
                    {item.title}
                    {item.optional ? <em className="optional-tag">Optional</em> : null}
                  </strong>
                  <small>{item.text}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <div className="dash-side">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Quick actions</h2>
                <p className="card-desc">Jump to the section you want to update.</p>
              </div>
            </div>
            <div className="quick-grid">
              <Link to="/home-page" className="quick-link">
                <Home size={17} aria-hidden="true" /> Edit home page
              </Link>
              <Link to="/specialists" className="quick-link">
                <Stethoscope size={17} aria-hidden="true" /> Manage specialists
              </Link>
              <Link to="/clinics" className="quick-link">
                <MapPin size={17} aria-hidden="true" /> Manage clinics & timings
              </Link>
              <Link to="/happy-patients" className="quick-link">
                <HeartHandshake size={17} aria-hidden="true" /> Add a patient video
              </Link>
              <Link to="/notifications" className="quick-link">
                <Bell size={17} aria-hidden="true" /> Schedule a notification
              </Link>
              <Link to="/media" className="quick-link">
                <Images size={17} aria-hidden="true" /> Open media library
              </Link>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Recent media</h2>
                <p className="card-desc">Latest files uploaded to storage.</p>
              </div>
              <Link to="/media" className="text-btn">
                View all
              </Link>
            </div>
            {data.media.length === 0 ? (
              <p className="hint">No files uploaded yet. Use the Media Library to upload images and videos.</p>
            ) : (
              <div className="recent-media">
                {data.media.slice(0, 3).map((item) => (
                  <div className="recent-media-item" key={item.id}>
                    <div className="recent-thumb">
                      {item.file_type === 'video' ? (
                        <video src={item.public_url} muted playsInline preload="metadata" />
                      ) : (
                        <img src={item.public_url} alt="" loading="lazy" />
                      )}
                    </div>
                    <div>
                      <strong title={item.file_name}>{item.file_name}</strong>
                      <small>
                        {item.file_type} · {formatBytes(item.size_bytes)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
