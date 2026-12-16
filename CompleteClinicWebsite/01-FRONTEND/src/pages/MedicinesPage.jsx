import { AlertCircle, Pill } from 'lucide-react';
import { useContent } from '../content.jsx';
import { EmptyState, PageHead, SafeImage } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

const MEDICINE_ROWS = [
  { key: 'intended_use', hi: 'किस काम की है', en: 'Intended use' },
  { key: 'patient_information', hi: 'किसे खानी है', en: 'Patient information' },
  { key: 'how_to_take', hi: 'कैसे और कितनी मात्रा में लें', en: 'How to take' },
  { key: 'when_to_take', hi: 'कब खानी है', en: 'When to take' },
  { key: 'precautions', hi: 'सावधानियाँ', en: 'Precautions' },
];

export default function MedicinesPage() {
  usePageTitle('Special Medicine');
  const { data } = useContent();
  const medicines = data.medicines;

  return (
    <div className="page">
      <PageHead
        eyebrow="Clinic-approved information"
        title="Special Medicine"
        description="विशेष दवाइयाँ — हमारी क्लिनिक की दवाइयों की जानकारी: दवा किस काम की है, किसे खानी है, कब खानी है और कितनी मात्रा में। कोई भी दवा शुरू करने से पहले डॉक्टर से सलाह ज़रूर लें।"
      />
      <section className="section page-section">
        <div className="disclaimer glass" role="note">
          <AlertCircle size={20} aria-hidden="true" />
          <p>
            <strong>Important:</strong> The medicine information below is supplied and approved by the clinic
            administrator. It is general information only and is not a substitute for advice from a qualified doctor.
            Always consult your doctor before starting, stopping or changing any medicine.
          </p>
        </div>

        {medicines.length > 0 ? (
          <div className="meds">
            {medicines.map((medicine) => (
              <article className="med glass" key={medicine.id}>
                <div className="mp">
                  <SafeImage
                    src={medicine.image_url}
                    alt={medicine.name}
                    fallback={<span>दवा की फोटो</span>}
                  />
                </div>
                <h3>{medicine.name}</h3>
                <p className="med-desc">{medicine.description}</p>
                <dl>
                  {MEDICINE_ROWS.map((row) => (
                    <div className="med-row" key={row.key}>
                      <dt>
                        <span>{row.hi}</span>
                        <small>{row.en}</small>
                      </dt>
                      <dd>{medicine[row.key]}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon={Pill} title="Medicine information will appear here soon">
            <p>The clinic administrator has not published any medicine information yet.</p>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
