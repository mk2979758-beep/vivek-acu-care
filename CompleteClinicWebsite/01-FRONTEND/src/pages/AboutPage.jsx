import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContent } from '../content.jsx';
import { PageHead, SafeImage } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

function ImagePlaceholder({ label }) {
  return (
    <div className="pic-placeholder">
      <Leaf size={30} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export default function AboutPage() {
  usePageTitle('About Our Clinic');
  const { data } = useContent();
  const about = data.about;

  return (
    <div className="page">
      <PageHead eyebrow="About Our Clinic" title={about.heading} description={about.introduction} />
      <section className="section page-section about-page">
        <div className="about-split">
          <div className="glass prose-card">
            <h2>{about.therapy_heading}</h2>
            <p>{about.therapy_description}</p>
            <div className="cta">
              <Link to="/specialists" className="btn glass sm">
                Meet our specialists
              </Link>
              <Link to="/clinics" className="btn main sm">
                Clinics and timings
              </Link>
            </div>
          </div>
          <figure className="glass media-card">
            <div className="media-frame">
              <SafeImage
                src={about.therapy_image_url || about.image_url}
                alt={about.image_caption || 'Our clinic'}
                fallback={<ImagePlaceholder label="Therapy image" />}
              />
            </div>
            {about.image_caption ? <figcaption>{about.image_caption}</figcaption> : null}
          </figure>
        </div>

        <div className="about-split about-split-reverse">
          <div className="glass prose-card">
            <span className="eyebrow">Our clinic</span>
            <h2>Care you can understand</h2>
            <p>{about.clinic_details}</p>
          </div>
          <figure className="glass media-card">
            <div className="media-frame">
              <SafeImage
                src={about.image_url || about.therapy_image_url}
                alt={about.image_caption || 'Clinic space'}
                fallback={<ImagePlaceholder label="Clinic image" />}
              />
            </div>
            {about.image_caption ? <figcaption>{about.image_caption}</figcaption> : null}
          </figure>
        </div>
      </section>
    </div>
  );
}
