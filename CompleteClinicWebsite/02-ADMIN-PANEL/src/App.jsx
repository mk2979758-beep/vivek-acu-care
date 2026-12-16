import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth.jsx';
import { ToastProvider } from './ui.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import WebsiteSettingsPage from './pages/WebsiteSettingsPage.jsx';
import HomePageEditor from './pages/HomePageEditor.jsx';
import SpecialistsPage from './pages/SpecialistsPage.jsx';
import AboutClinicPage from './pages/AboutClinicPage.jsx';
import ClinicsPage from './pages/ClinicsPage.jsx';
import MedicinesPage from './pages/MedicinesPage.jsx';
import HappyPatientsPage from './pages/HappyPatientsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ContactDetailsPage from './pages/ContactDetailsPage.jsx';
import FooterPage from './pages/FooterPage.jsx';
import MediaLibraryPage from './pages/MediaLibraryPage.jsx';
import AccountSettingsPage from './pages/AccountSettingsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="website-settings" element={<WebsiteSettingsPage />} />
              <Route path="home-page" element={<HomePageEditor />} />
              <Route path="specialists" element={<SpecialistsPage />} />
              <Route path="about-clinic" element={<AboutClinicPage />} />
              <Route path="clinics" element={<ClinicsPage />} />
              <Route path="medicines" element={<MedicinesPage />} />
              <Route path="happy-patients" element={<HappyPatientsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="contact-details" element={<ContactDetailsPage />} />
              <Route path="footer" element={<FooterPage />} />
              <Route path="media" element={<MediaLibraryPage />} />
              <Route path="account" element={<AccountSettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
