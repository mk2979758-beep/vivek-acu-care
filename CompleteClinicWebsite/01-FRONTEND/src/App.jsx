import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ContentProvider, useContent } from './content.jsx';
import { ErrorState, Footer, Header, LoadingState } from './components.jsx';
import HomePage from './pages/HomePage.jsx';
import SpecialistsPage from './pages/SpecialistsPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ClinicsPage from './pages/ClinicsPage.jsx';
import MedicinesPage from './pages/MedicinesPage.jsx';
import HappyPatientsPage from './pages/HappyPatientsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Shell() {
  const { loading, error, data, reload } = useContent();

  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingState />;

  return (
    <div className="site">
      <Header />
      <main id="main">
        {error ? (
          <div className="offline-banner glass" role="status">
            {error}
          </div>
        ) : null}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/specialists" element={<SpecialistsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/clinics" element={<ClinicsPage />} />
          <Route path="/medicines" element={<MedicinesPage />} />
          <Route path="/happy-patients" element={<HappyPatientsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ContentProvider>
        <ScrollToTop />
        <Shell />
      </ContentProvider>
    </BrowserRouter>
  );
}
