import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { adminApi, getSession, loginRequest, logoutRequest, setSessionProfile } from './api.js';
import { LoadingBlock } from './ui.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    loading: Boolean(getSession()?.access_token),
    profile: getSession()?.profile || null,
  });

  useEffect(() => {
    let active = true;

    async function checkSession() {
      if (!getSession()?.access_token) {
        setState({ loading: false, profile: null });
        return;
      }
      try {
        const data = await adminApi.refreshProfile();
        setSessionProfile(data.profile);
        if (active) setState({ loading: false, profile: data.profile });
      } catch {
        if (active) setState({ loading: false, profile: null });
      }
    }

    checkSession();
    const onLogout = () => setState({ loading: false, profile: null });
    window.addEventListener('admin:logout', onLogout);
    return () => {
      active = false;
      window.removeEventListener('admin:logout', onLogout);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    setState({ loading: false, profile: data.profile });
    return data.profile;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setState({ loading: false, profile: null });
  }, []);

  const refreshProfile = useCallback(async () => {
    const data = await adminApi.refreshProfile();
    setSessionProfile(data.profile);
    setState({ loading: false, profile: data.profile });
    return data.profile;
  }, []);

  const setProfile = useCallback((profile) => {
    setSessionProfile(profile);
    setState((prev) => ({ ...prev, profile }));
  }, []);

  return (
    <AuthContext.Provider
      value={{ loading: state.loading, profile: state.profile, login, logout, refreshProfile, setProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function RequireAuth({ children }) {
  const { loading, profile } = useAuth();

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card card">
          <LoadingBlock label="Checking your session…" />
        </div>
      </div>
    );
  }

  if (!profile) return <Navigate to="/login" replace />;
  return children;
}
