import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Clock,
  ExternalLink,
  HeartHandshake,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { useContent } from './content.jsx';
import {
  DAY_NAMES,
  formatDate,
  formatDateRange,
  formatDayHours,
  getBranchStatus,
  isExternalHref,
  isSafeHref,
  telHref,
} from './api.js';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/specialists', label: 'Specialists' },
  { to: '/about', label: 'About' },
  { to: '/clinics', label: 'Clinics' },
  { to: '/medicines', label: 'Special Medicine' },
  { to: '/happy-patients', label: 'Happy Patients' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/contact', label: 'Contact' },
];

export function SmartLink({ href, children, className, ...rest }) {
  const safe = isSafeHref(href) ? href : '#';
  if (safe.startsWith('/')) {
    return (
      <Link to={safe} className={className} {...rest}>
        {children}
      </Link>
    );
  }
  const external = isExternalHref(safe);
  return (
    <a
      href={safe}
      className={className}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}

export function BrandMark({ site, className = 'brand-mark' }) {
  const [failed, setFailed] = useState(false);
  const src = !failed && site?.logo_url ? site.logo_url : '/images/logo.svg';
  return (
    <img
      src={src}
      alt=""
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

export function SafeImage({ src, alt, fallback = null, ...rest }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return fallback;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}

export function Header() {
  const { data } = useContent();
  if (!data) return null;
  const site = data.site_settings;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="topbar">
        <div className="topbar-inner">
          <BrandMark site={site} className="topbar-logo" />
          <div>
            <div className="topbar-name">{site.clinic_name_hi || site.clinic_name}</div>
            {site.location_line ? <small>{site.location_line}</small> : null}
          </div>
        </div>
      </div>
      <nav className="glass nav" aria-label="Main navigation">
        <div className="links">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `l${isActive ? ' on' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}

export function Footer() {
  const { data } = useContent();
  if (!data) return null;
  const site = data.site_settings;
  const footer = data.footer;
  const contact = data.contact;
  const links = (footer.links || []).filter((link) => link.label && isSafeHref(link.href));
  const adminUrl = import.meta.env.VITE_ADMIN_URL;

  return (
    <footer className="footer">
      <div className="footer-card glass">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brandline">
              <BrandMark site={site} className="footer-logo" />
              <div>
                <strong>{site.clinic_name}</strong>
                {site.location_line ? <span>{site.location_line}</span> : null}
              </div>
            </div>
            {footer.description ? <p>{footer.description}</p> : null}
          </div>

          <div className="footer-col">
            <h3>Explore</h3>
            <div className="footer-links">
              {links.map((link, index) => (
                <SmartLink key={`${link.href}-${index}`} href={link.href}>
                  {link.label}
                </SmartLink>
              ))}
            </div>
          </div>

          <div className="footer-col">
            <h3>Contact</h3>
            <div className="footer-contact">
              {(contact.phones || []).map((phone, index) => (
                <a key={`${phone.number}-${index}`} href={telHref(phone.number)}>
                  <Phone size={15} aria-hidden="true" />
                  <span>
                    {phone.label ? <small>{phone.label}</small> : null}
                    {phone.number}
                  </span>
                </a>
              ))}
              {contact.address ? (
                <p>
                  <MapPin size={15} aria-hidden="true" />
                  <span>{contact.address}</span>
                </p>
              ) : null}
              {contact.email ? (
                <a href={`mailto:${contact.email}`}>
                  <Mail size={15} aria-hidden="true" />
                  <span>{contact.email}</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>{footer.copyright_text}</span>
          {adminUrl ? (
            <a href={adminUrl} rel="noopener noreferrer">
              Admin Panel
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

export function PageHead({ eyebrow, title, description, children }) {
  return (
    <header className="page-head">
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h1>{title}</h1>
      {description ? <p className="page-lead">{description}</p> : null}
      {children}
    </header>
  );
}

export function EmptyState({ icon: Icon = AlertCircle, title, children }) {
  return (
    <div className="state-card glass">
      <div className="state-icon">
        <Icon size={26} aria-hidden="true" />
      </div>
      <h3>{title}</h3>
      {children ? <div className="state-copy">{children}</div> : null}
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="full-state" role="status" aria-live="polite">
      <div className="full-state-inner glass">
        <LoaderCircle size={30} className="spin" aria-hidden="true" />
        <p>Loading the clinic website…</p>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="full-state" role="alert">
      <div className="full-state-inner glass">
        <AlertCircle size={30} aria-hidden="true" />
        <h2>We could not load the website</h2>
        <p>{message || 'Please try again in a moment.'}</p>
        {onRetry ? (
          <button type="button" className="btn main" onClick={onRetry}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function NotificationNote({ item }) {
  const dates = formatDateRange(item.start_date, item.end_date);
  return (
    <article className="note glass">
      {item.image_url ? (
        <div className="note-thumb">
          <SafeImage src={item.image_url} alt="" />
        </div>
      ) : null}
      <div className="note-body">
        <h3>
          <span className="dot" aria-hidden="true" />
          {item.title}
        </h3>
        <p>{item.description}</p>
        {dates ? (
          <small>
            <CalendarDays size={13} aria-hidden="true" /> {dates}
          </small>
        ) : null}
      </div>
    </article>
  );
}

export function SpecialistCard({ person }) {
  const initial = (person.name || 'S').replace(/^(Dr\.?\s*)/i, '').trim().charAt(0).toUpperCase() || 'S';
  return (
    <article className="doc glass">
      <div className="ph">
        <SafeImage
          src={person.photo_url}
          alt={`Photo of ${person.name}`}
          fallback={<span>{initial}</span>}
        />
      </div>
      <h3>{person.name}</h3>
      {person.qualification ? <div className="qual">{person.qualification}</div> : null}
      <p>{person.specialization}</p>
      {person.experience ? <span className="exp">{person.experience}</span> : null}
      {person.description ? <p className="doc-copy">{person.description}</p> : null}
    </article>
  );
}

export function StatusBadge({ branch }) {
  const status = getBranchStatus(branch);
  const className = status.state === 'open' ? 'open' : status.state === 'confirm' ? 'wait' : 'shut';
  return (
    <span className={`badge ${className}`} title={status.detail || undefined}>
      <i aria-hidden="true" />
      <em>{status.label}</em>
    </span>
  );
}

export function Schedule({ branch }) {
  const timings = [...(branch.timings || [])].sort((a, b) => a.day_of_week - b.day_of_week);
  const today = new Date().getDay();
  if (!timings.length) {
    return <div className="week glass"><p className="week-empty">Weekly timings will be added soon.</p></div>;
  }
  return (
    <div className="week glass" aria-label={`Weekly timings for ${branch.name}`}>
      {timings.map((timing) => {
        const isToday = Number(timing.day_of_week) === today;
        const noFixedHours = !timing.is_closed && !timing.opens_at && !timing.closes_at;
        return (
          <div
            key={timing.day_of_week}
            className={`day${isToday ? ' today' : ''}${timing.is_closed ? ' closed' : ''}`}
          >
            <span>
              {DAY_NAMES[timing.day_of_week]}
              {isToday ? ' · Today' : ''}
            </span>
            <span className={noFixedHours ? 'soft' : ''}>
              {formatDayHours(timing)}
              {timing.notes && !noFixedHours && !timing.is_closed ? ` · ${timing.notes}` : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function MapButton({ mapsUrl, label = 'Open in Google Maps', small = true }) {
  if (!mapsUrl || !isSafeHref(mapsUrl)) return null;
  return (
    <a className={`btn glass${small ? ' sm' : ''}`} href={mapsUrl} target="_blank" rel="noopener noreferrer">
      <MapPin size={16} aria-hidden="true" /> {label} <ExternalLink size={14} aria-hidden="true" />
    </a>
  );
}

export function ClinicPanel({ branch }) {
  const phoneLink = telHref(branch.phone);
  const status = getBranchStatus(branch);
  return (
    <div className="panel on" role="tabpanel" id={`panel-${branch.id}`}>
      <div className="info glass">
        <h3>{branch.name}</h3>
        <p>{branch.address}</p>
        <StatusBadge branch={branch} />
        {branch.description ? <p className="branch-desc">{branch.description}</p> : null}
        <div className="cta" style={{ marginTop: 20 }}>
          {phoneLink ? (
            <a className="btn main sm" href={phoneLink}>
              <Phone size={16} aria-hidden="true" /> Call to book
            </a>
          ) : null}
          {branch.phone ? <span className="phone-inline">{branch.phone}</span> : null}
        </div>
      </div>

      <Schedule branch={branch} />

      {branch.temporarily_closed ? (
        <div className="closure glass" role="status">
          <AlertCircle size={18} aria-hidden="true" />
          <div>
            <strong>Temporarily closed</strong>
            <p>{branch.temporary_closure_note || 'Please call before visiting.'}</p>
            {branch.closure_until ? (
              <small>Expected to reopen: {formatDate(branch.closure_until)}</small>
            ) : null}
          </div>
        </div>
      ) : null}

      {branch.hours_note ? (
        <div className="hours-note glass">
          <Clock size={18} aria-hidden="true" />
          <p>{branch.hours_note}</p>
        </div>
      ) : null}

      <div className="info loc glass">
        <h3>Location</h3>
        <p>{branch.address}</p>
        {status.detail && status.state !== 'open' && !branch.hours_note ? (
          <p className="soft">{status.detail}</p>
        ) : null}
        <div className="cta">
          <MapButton mapsUrl={branch.maps_url} />
          {phoneLink ? (
            <a className="btn glass sm" href={phoneLink}>
              <Phone size={16} aria-hidden="true" /> {branch.phone}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ClinicTabs({ branches }) {
  const [activeId, setActiveId] = useState(branches[0]?.id || '');
  const tabRefs = useRef({});
  const [lens, setLens] = useState({ left: 0, width: 0, ready: false });

  const activeBranch = branches.find((branch) => branch.id === activeId) || branches[0];

  const moveLens = useCallback((id) => {
    const node = tabRefs.current[id];
    if (!node) return;
    setLens({ left: node.offsetLeft, width: node.offsetWidth, ready: true });
  }, []);

  useEffect(() => {
    if (!branches.some((branch) => branch.id === activeId) && branches[0]) {
      setActiveId(branches[0].id);
    }
  }, [branches, activeId]);

  useEffect(() => {
    if (!activeBranch) return undefined;
    moveLens(activeBranch.id);
    const onResize = () => moveLens(activeBranch.id);
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) document.fonts.ready.then(onResize).catch(() => {});
    return () => window.removeEventListener('resize', onResize);
  }, [activeBranch, moveLens]);

  if (!branches.length) return null;

  return (
    <div className="clinic-tabs-wrap">
      <div className="tabs glass" role="tablist" aria-label="Choose a clinic">
        <span
          className={`lens${lens.ready ? ' ready' : ''}`}
          style={{ left: lens.left, width: lens.width }}
          aria-hidden="true"
        />
        {branches.map((branch) => (
          <button
            key={branch.id}
            type="button"
            role="tab"
            id={`tab-${branch.id}`}
            aria-selected={branch.id === activeBranch.id}
            aria-controls={`panel-${branch.id}`}
            className={branch.id === activeBranch.id ? 'on' : ''}
            ref={(node) => {
              tabRefs.current[branch.id] = node;
            }}
            onClick={() => setActiveId(branch.id)}
          >
            {branch.name.replace(/\s+Clinic$/i, '') || branch.name}
          </button>
        ))}
      </div>
      {activeBranch ? <ClinicPanel branch={activeBranch} /> : null}
    </div>
  );
}

export function ContactCards({ contact, includeAddress = true }) {
  const phones = contact.phones || [];
  return (
    <div className="contact">
      {phones.map((phone, index) => (
        <div className="glass contact-card" key={`${phone.number}-${index}`}>
          <h3>{phone.label || 'Clinic phone'}</h3>
          <p className="phone-number">{phone.number}</p>
          <a className="btn main sm" href={telHref(phone.number)}>
            <Phone size={16} aria-hidden="true" /> Call now
          </a>
        </div>
      ))}
      {contact.email ? (
        <div className="glass contact-card">
          <h3>Email</h3>
          <p className="phone-number email">{contact.email}</p>
          <a className="btn main sm" href={`mailto:${contact.email}`}>
            <Mail size={16} aria-hidden="true" /> Send email
          </a>
        </div>
      ) : null}
      {includeAddress && contact.address ? (
        <div className="glass contact-card">
          <h3>Clinic address</h3>
          <p>{contact.address}</p>
          <MapButton mapsUrl={contact.maps_url} />
        </div>
      ) : null}
    </div>
  );
}

function PlayGlyph() {
  return (
    <span className="play-glyph" aria-hidden="true">
      <Play size={24} fill="currentColor" />
    </span>
  );
}

export function VideoCard({ item, onPlay }) {
  return (
    <article className="case glass">
      <button
        type="button"
        className="case-media"
        onClick={() => onPlay(item)}
        aria-label={`Play video review: ${item.review_title}`}
      >
        <SafeImage
          src={item.thumbnail_url}
          alt=""
          fallback={
            <span className="case-fallback" aria-hidden="true">
              {(item.patient_label || 'P').charAt(0).toUpperCase()}
            </span>
          }
        />
        <PlayGlyph />
      </button>
      <div className="case-tags">
        <span className="tag">
          <HeartHandshake size={13} aria-hidden="true" /> {item.patient_label}
        </span>
        {item.is_anonymous ? <span className="tag ghost">Anonymous</span> : null}
        {item.review_date ? <span className="tag ghost">{formatDate(item.review_date)}</span> : null}
      </div>
      <h3>{item.review_title}</h3>
      <p>{item.review_description}</p>
    </article>
  );
}

export function VideoModal({ item, onClose }) {
  const closeRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!item) return undefined;
    setFailed(false);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-panel glass" role="dialog" aria-modal="true" aria-labelledby="video-modal-title">
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close video">
          <X size={22} aria-hidden="true" />
        </button>
        <div className="modal-video-wrap">
          {failed ? (
            <div className="video-error">
              <AlertCircle size={26} aria-hidden="true" />
              <p>This video could not be played in your browser. Please try again later.</p>
            </div>
          ) : (
            <video
              key={item.id}
              src={item.video_url}
              poster={item.thumbnail_url || undefined}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onError={() => setFailed(true)}
            />
          )}
        </div>
        <div className="modal-copy">
          <div className="case-tags">
            <span className="tag">
              <HeartHandshake size={13} aria-hidden="true" /> {item.patient_label}
            </span>
            {item.is_anonymous ? <span className="tag ghost">Anonymous</span> : null}
            {item.review_date ? <span className="tag ghost">{formatDate(item.review_date)}</span> : null}
          </div>
          <h3 id="video-modal-title">{item.review_title}</h3>
          <p>{item.review_description}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function ViewAllLink({ to, children }) {
  return (
    <Link to={to} className="text-link">
      {children} <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}
