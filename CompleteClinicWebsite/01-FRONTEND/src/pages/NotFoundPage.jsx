import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { PageHead } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

export default function NotFoundPage() {
  usePageTitle('Page Not Found');
  return (
    <div className="page">
      <PageHead
        eyebrow="404"
        title="This page could not be found."
        description="The page may have moved, or the link may be wrong. Use the button below to return to the clinic home page."
      />
      <section className="section page-section">
        <Link to="/" className="btn main">
          <Home size={17} aria-hidden="true" /> Back to home
        </Link>
      </section>
    </div>
  );
}
