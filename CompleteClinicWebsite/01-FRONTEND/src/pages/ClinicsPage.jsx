import { MapPin } from 'lucide-react';
import { useContent } from '../content.jsx';
import { ClinicPanel, EmptyState, PageHead } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

export default function ClinicsPage() {
  usePageTitle('Clinics & Timings');
  const { data } = useContent();
  const branches = data.branches;

  return (
    <div className="page">
      <PageHead
        eyebrow="Visit Us"
        title="Clinics and timings"
        description="Choose a clinic to see the address, weekly opening hours, closed days, temporary closure information and directions."
      />
      <section className="section page-section">
        {branches.length > 0 ? (
          <div className="branch-list">
            {branches.map((branch) => (
              <article className="branch-block" key={branch.id}>
                <ClinicPanel branch={branch} />
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon={MapPin} title="Clinic details are being updated">
            <p>Branch addresses and timings will appear here soon. Please call the clinic or check back shortly.</p>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
