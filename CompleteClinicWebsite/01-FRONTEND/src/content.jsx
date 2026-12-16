import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { fetchPublicContent } from './api.js';

const ContentContext = createContext(null);

export function ContentProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const lastLoaded = useRef(0);

  const load = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchPublicContent(signal);
      lastLoaded.current = Date.now();
      setState({ loading: false, error: null, data });
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (silent && state.data) return;
      setState((prev) => ({ loading: false, error: error.message || 'Something went wrong.', data: prev.data }));
    }
    // state.data is intentionally omitted: silent refresh should not reset content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal });
    return () => controller.abort();
  }, [load]);

  // Refresh silently when a visitor returns to the tab after an admin update.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && lastLoaded.current && Date.now() - lastLoaded.current > 60000) {
        load({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [load]);

  const reload = useCallback(() => load(), [load]);

  return <ContentContext.Provider value={{ ...state, reload }}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const value = useContext(ContentContext);
  if (!value) throw new Error('useContent must be used inside ContentProvider');
  return value;
}
