import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../content.jsx';
import { ContactCards, EmptyState, PageHead } from '../components.jsx';
import { isSafeHref, telHref } from '../api.js';
import { usePageTitle } from '../usePageTitle.js';

export default function ContactPage() {
  usePageTitle('Contact Us');
  const { data } = useContent();
  const { contact, branches } = data;
  const hasContact = (contact.phones || []).length > 0 || Boolean(contact.address) || Boolean(contact.email);

  return (
    <div className="page">
      <PageHead
        eyebrow="Contact"
        title="संपर्क करें · Contact us"
        description="Call us to book an appointment or ask about clinic timings. Tap any call button to open your phone dialer."
      />
      <section className="section page-section">
        {hasContact ? (
          <ContactCards contact={contact} includeAddress />
        ) : (
          <EmptyState icon={Phone} title="Contact details are being updated">
            <p>Phone numbers and the clinic address will appear here soon.</p>
          </EmptyState>
        )}
      </section>

      {branches.length > 0 ? (
        <section className="section">
          <h2>Clinic locations</h2>
          <p className="sub">Call the branch before you travel so we can confirm the day and the available practitioner.</p>
          <div className="contact">
            {branches.map((branch) => (
              <div className="glass contact-card" key={branch.id}>
                <h3>{branch.name}</h3>
                <p>{branch.address}</p>
                <div className="cta">
                  {telHref(branch.phone) ? (
                    <a className="btn main sm" href={telHref(branch.phone)}>
                      <Phone size={16} aria-hidden="true" /> {branch.phone}
                    </a>
                  ) : null}
                  {isSafeHref(branch.maps_url) ? (
                    <a className="btn glass sm" href={branch.maps_url} target="_blank" rel="noopener noreferrer">
                      <MapPin size={16} aria-hidden="true" /> Maps <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <div className="center-link">
            <Link to="/clinics" className="text-link">
              View full weekly timings
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
