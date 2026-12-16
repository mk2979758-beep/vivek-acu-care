import { useCallback, useState } from 'react';
import { HeartHandshake, ShieldCheck } from 'lucide-react';
import { useContent } from '../content.jsx';
import { EmptyState, PageHead, VideoCard, VideoModal } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

export default function HappyPatientsPage() {
  usePageTitle('Happy Patients');
  const { data } = useContent();
  const patients = data.happy_patients;
  const [activeVideo, setActiveVideo] = useState(null);
  const closeVideo = useCallback(() => setActiveVideo(null), []);

  return (
    <div className="page">
      <PageHead
        eyebrow="Happy Patients"
        title="हैप्पी पेशेंट · Real stories"
        description="Real patient experiences, shared in their own words. Tap a video card to open the player. Every story is published only with the patient's consent."
      />
      <section className="section page-section">
        {patients.length > 0 ? (
          <>
            <div className="cases">
              {patients.map((item) => (
                <VideoCard key={item.id} item={item} onPlay={setActiveVideo} />
              ))}
            </div>
            <p className="privacy-note">
              <ShieldCheck size={16} aria-hidden="true" /> Published only with patient consent. Individual results
              vary; this is a personal experience, not medical advice.
            </p>
          </>
        ) : (
          <EmptyState icon={HeartHandshake} title="Real patient stories will appear here">
            <p>
              We publish video reviews only after a patient gives consent. No testimonials have been published yet.
              Please check back soon.
            </p>
          </EmptyState>
        )}
      </section>
      <VideoModal item={activeVideo} onClose={closeVideo} />
    </div>
  );
}
