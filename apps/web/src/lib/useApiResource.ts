import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, getApiData } from './api';

export interface ApiResource<T> {
  loading: boolean;
  data: T | null;
  error: string | null;
  refresh: () => void;
}

export function useApiResource<T>(path: string, enabled: boolean): ApiResource<T> {
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setData(null);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void getApiData<T>(path, controller.signal).then((value) => {
      setData(value);
      setError(null);
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      setData(null);
      setError(cause instanceof ApiRequestError ? cause.message : 'دریافت داده از API ناموفق بود.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [enabled, path, revision]);

  return { loading, data, error, refresh };
}
