import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpenText,
  CircleUserRound,
  ExternalLink,
  HeartHandshake,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PanelBottom,
  Phone,
  Pill,
  Settings,
  Stethoscope,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { initials, publicUrl } from '../utils.js';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Overview', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Website content',
    items: [
      { to: '/website-settings', label: 'Website Settings', icon: Settings },
      { to: '/home-page', label: 'Home Page', icon: Home },
      { to: '/specialists', label: 'Specialists', icon: Stethoscope },
      { to: '/about-clinic', label: 'About Clinic', icon: BookOpenText },
      { to: '/clinics', label: 'Clinics and Timings', icon: MapPin },
      { to: '/medicines', label: 'Special Medicine', icon: Pill },
      { to: '/happy-patients', label: 'Happy Patients', icon: HeartHandshake },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/contact-details', label: 'Contact Details', icon: Phone },
      { to: '/footer', label: 'Footer', icon: PanelBottom },
    ],
  },
  {
    label: 'Library',
    items: [{ to: '/media', label: 'Media Library', icon: Images }],
  },
  {
    label: 'Account',
    items: [{ to: '/account', label: 'Account Settings', icon: UserCog }],
  },
];

const PAGE_TITLES = {
  '/': 'Overview',
  '/website-settings': 'Website Settings',
  '/home-page': 'Home Page',
  '/specialists': 'Specialists',
  '/about-clinic': 'About Clinic',
  '/clinics': 'Clinics and Timings',
  '/medicines': 'Special Medicine',
  '/happy-patients': 'Happy Patients',
  '/notifications': 'Notifications',
  '/contact-details': 'Contact Details',
  '/footer': 'Footer',
  '/media': 'Media Library',
  '/account': 'Account Settings',
};

export default function AdminLayout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const pageTitle = PAGE_TITLES[location.pathname] || 'Admin Panel';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside className={`sidebar${menuOpen ? ' open' : ''}`} aria-label="Admin navigation">
        <div className="sidebar-brand">
          <img src="/images/logo.svg" alt="" className="sidebar-logo" />
          <div>
            <strong>Vivek Clinic</strong>
            <span>Admin Panel</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <p>Changes saved here appear on the public website immediately. No redeploy is needed.</p>
        </div>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation menu"
        />
      ) : null}

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <span className="topbar-title">{pageTitle}</span>
          </div>

          <div className="topbar-right">
            <a className="btn ghost sm hide-small" href={publicUrl('/')} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={15} aria-hidden="true" /> View website
            </a>
            <div className="topbar-user" title={profile?.email || ''}>
              <span className="avatar" aria-hidden="true">
                {initials(profile?.full_name || profile?.email || 'Admin')}
              </span>
              <span className="user-meta">
                <strong>{profile?.full_name || 'Administrator'}</strong>
                <small>{profile?.role === 'editor' ? 'Editor' : 'Administrator'}</small>
              </span>
            </div>
            <button type="button" className="btn ghost sm" onClick={handleLogout} aria-label="Sign out">
              <LogOut size={15} aria-hidden="true" /> <span className="hide-small">Sign out</span>
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
