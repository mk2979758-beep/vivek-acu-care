import { Users } from 'lucide-react';
import { useContent } from '../content.jsx';
import { EmptyState, PageHead, SpecialistCard } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

export default function SpecialistsPage() {
  usePageTitle('Our Specialists');
  const { data } = useContent();
  const specialists = data.specialists;

  return (
    <div className="page">
      <PageHead
        eyebrow="Our Team"
        title="Meet our specialists"
        description="Experienced practitioners who will guide your treatment from the first visit. Every profile below is published by the clinic administrator."
      />
      <section className="section page-section">
        {specialists.length > 0 ? (
          <div className="docs">
            {specialists.map((person) => (
              <SpecialistCard key={person.id} person={person} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Users} title="Specialist profiles are being updated">
            <p>Our team details will appear here soon. Please check back shortly or call the clinic for help.</p>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
