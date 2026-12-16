import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, HeartHandshake, Leaf, Sparkles } from 'lucide-react';
import { useContent } from '../content.jsx';
import { isSafeHref, formatDate } from '../api.js';
import {
  BrandMark,
  ClinicTabs,
  ContactCards,
  EmptyState,
  NotificationNote,
  SafeImage,
  SmartLink,
  SpecialistCard,
  VideoCard,
  VideoModal,
  ViewAllLink,
} from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

function HeroPlaceholder({ site }) {
  return (
    <div className="hero-placeholder">
      <BrandMark site={site} className="hero-placeholder-logo" />
      <span>क्लिनिक की फोटो</span>
    </div>
  );
}

function AboutPlaceholder() {
  return (
    <div className="pic-placeholder">
      <Leaf size={30} aria-hidden="true" />
      <span>Clinic image</span>
    </div>
  );
}

export default function HomePage() {
  usePageTitle('');
  const { data } = useContent();
  const {
    site_settings: site,
    hero,
    about,
    contact,
    specialists,
    branches,
    happy_patients: patients,
    notifications,
  } = data;

  const [activeVideo, setActiveVideo] = useState(null);
  const closeVideo = useCallback(() => setActiveVideo(null), []);

  const primaryLabel = hero.primary_cta_label?.trim();
  const primaryUrl = isSafeHref(hero.primary_cta_url) ? hero.primary_cta_url : '';
  const secondaryLabel = hero.secondary_cta_label?.trim();
  const secondaryUrl = isSafeHref(hero.secondary_cta_url) ? hero.secondary_cta_url : '';
  const focusAreas = (hero.focus_areas || []).filter(Boolean);
  const stats = (hero.stats || []).filter((item) => item?.value || item?.label);
  const hasContact = (contact.phones || []).length > 0 || Boolean(contact.address) || Boolean(contact.email);

  return (
    <>
      {notifications.length > 0 ? (
        <div className="alert-wrap" id="alert">
          {notifications.slice(0, 2).map((item) => (
            <NotificationNote key={item.id} item={item} />
          ))}
          <Link to="/notifications" className="btn glass sm alert-more">
            <Bell size={15} aria-hidden="true" /> All notifications
          </Link>
        </div>
      ) : null}

      <section className="hero section" id="home">
        <div>
          <div className="brand">{site.clinic_name}</div>
          <h1>{hero.headline}</h1>
          <p className="hero-lead">{hero.description}</p>

          {primaryLabel || secondaryLabel ? (
            <div className="cta">
              {primaryLabel && primaryUrl ? (
                <SmartLink href={primaryUrl} className="btn main">
                  {primaryLabel} <ArrowRight size={17} aria-hidden="true" />
                </SmartLink>
              ) : null}
              {secondaryLabel && secondaryUrl ? (
                <SmartLink href={secondaryUrl} className="btn glass">
                  {secondaryLabel}
                </SmartLink>
              ) : null}
            </div>
          ) : null}

          {stats.length > 0 ? (
            <div className="stats">
              {stats.map((stat, index) => (
                <div className="stat glass" key={`${stat.label}-${index}`}>
                  <b>{stat.value}</b>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="banner glass">
          <div className="pic">
            <SafeImage
              src={hero.image_url}
              alt={`${site.clinic_name} clinic`}
              fallback={<HeroPlaceholder site={site} />}
            />
          </div>
        </div>
      </section>

      <section id="team" className="section">
        <div className="sec-head">
          <div>
            <h2>Meet our specialists</h2>
            <p className="sub">Experienced practitioners who will guide your treatment from the first visit.</p>
          </div>
          {specialists.length > 3 ? <ViewAllLink to="/specialists">All specialists</ViewAllLink> : null}
        </div>
        {specialists.length > 0 ? (
          <div className="docs">
            {specialists.slice(0, 3).map((person) => (
              <SpecialistCard key={person.id} person={person} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Sparkles} title="Specialist profiles are being updated">
            <p>Our team details will appear here soon. Please check back shortly.</p>
          </EmptyState>
        )}
      </section>

      <section id="about" className="section">
        <h2>{about.heading}</h2>
        <p className="sub">{about.introduction}</p>
        <div className="about">
          <div className="glass about-card">
            <h3>{about.therapy_heading}</h3>
            <p>{about.therapy_description}</p>
          </div>
          <div className="glass about-card">
            <h3>Our clinic</h3>
            <p>{about.clinic_details}</p>
          </div>
          <div className="glass about-visual">
            <div className="about-visual-media">
              <SafeImage src={about.image_url} alt={about.image_caption || 'Our clinic'} fallback={<AboutPlaceholder />} />
            </div>
            {about.image_caption ? <small>{about.image_caption}</small> : null}
            <Link to="/about" className="text-link">
              More about our clinic <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="visit" className="section">
        <h2>Clinics and timings</h2>
        <p className="sub">
          Visit us in Salempur or Bhatpar Rani. Choose a clinic to see today&apos;s status, the full week&apos;s timings
          and directions.
        </p>
        {branches.length > 0 ? (
          <ClinicTabs branches={branches} />
        ) : (
          <EmptyState title="Clinic details are being updated">
            <p>Branch addresses and timings will appear here soon.</p>
          </EmptyState>
        )}
        {branches.length > 1 ? (
          <div className="center-link">
            <ViewAllLink to="/clinics">Compare all clinics and timings</ViewAllLink>
          </div>
        ) : null}
      </section>

      <section id="contact" className="section">
        <h2>संपर्क करें</h2>
        <p className="sub">अपॉइंटमेंट के लिए किसी भी नंबर पर कॉल करें।</p>
        {hasContact ? (
          <ContactCards contact={contact} includeAddress />
        ) : (
          <EmptyState title="Contact details are being updated">
            <p>Phone numbers and the clinic address will appear here soon.</p>
          </EmptyState>
        )}
      </section>

      {hero.focus_title && focusAreas.length > 0 ? (
        <section id="care" className="section">
          <h2>{hero.focus_title}</h2>
          {hero.focus_description ? <p className="sub">{hero.focus_description}</p> : null}
          <div className="illbox glass">
            <div className="chips">
              {focusAreas.map((area, index) => (
                <span className="chip glass" key={`${area}-${index}`}>
                  {area}
                </span>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {patients.length > 0 ? (
        <section id="stories" className="section">
          <div className="sec-head">
            <div>
              <h2>Happy Patients</h2>
              <p className="sub">Real patient stories, shared with consent. Tap a card to watch the video.</p>
            </div>
            <ViewAllLink to="/happy-patients">All stories</ViewAllLink>
          </div>
          <div className="cases">
            {patients.slice(0, 2).map((item) => (
              <VideoCard key={item.id} item={item} onPlay={setActiveVideo} />
            ))}
          </div>
          <p className="privacy-note">
            <HeartHandshake size={15} aria-hidden="true" /> Every story is published only with the patient&apos;s
            consent.
          </p>
        </section>
      ) : null}

      <VideoModal item={activeVideo} onClose={closeVideo} />
    </>
  );
}
