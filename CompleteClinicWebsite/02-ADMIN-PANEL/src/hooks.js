import { useCallback, useEffect, useState } from 'react';
import { adminApi } from './api.js';

/** Loads and mutates a sortable admin collection (specialists, branches, etc.). */
export function useResource(endpoint) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.get(endpoint);
      setItems(data.items || []);
      return data.items || [];
    } catch (loadError) {
      setError(loadError.message || 'Could not load this section.');
      return [];
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminApi
      .get(endpoint)
      .then((data) => {
        if (active) setItems(data.items || []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Could not load this section.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint]);

  const create = useCallback(
    async (payload) => {
      const data = await adminApi.post(endpoint, payload);
      setItems((prev) => [...prev, data.item]);
      return data.item;
    },
    [endpoint],
  );

  const update = useCallback(
    async (id, payload) => {
      const data = await adminApi.put(`${endpoint}/${id}`, payload);
      setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
      return data.item;
    },
    [endpoint],
  );

  const remove = useCallback(
    async (id) => {
      await adminApi.delete(`${endpoint}/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [endpoint],
  );

  const setStatus = useCallback(
    async (id, status) => {
      const data = await adminApi.patch(`${endpoint}/${id}/status`, { status });
      setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
      return data.item;
    },
    [endpoint],
  );

  const reorder = useCallback(
    async (ids) => {
      const data = await adminApi.patch(`${endpoint}/reorder`, { ids });
      setItems(data.items || []);
      return data.items || [];
    },
    [endpoint],
  );

  return { items, setItems, loading, error, reload, create, update, remove, setStatus, reorder };
}

/** Loads and saves a single-row content section. */
export function useSingleton(endpoint) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await adminApi.get(endpoint);
      setItem(data.item);
      return data.item;
    } catch (error) {
      setLoadError(error.message || 'Could not load this content.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    adminApi
      .get(endpoint)
      .then((data) => {
        if (active) setItem(data.item);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Could not load this content.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint]);

  const save = useCallback(
    async (payload) => {
      const data = await adminApi.put(endpoint, payload);
      setItem(data.item);
      return data.item;
    },
    [endpoint],
  );

  return { item, setItem, loading, loadError, reload, save };
}
