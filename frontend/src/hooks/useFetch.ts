import { useEffect, useState } from "react";

interface FetchState<T> {
  url: string | null;
  data: T | null;
  error: string | null;
}

export interface UseFetchReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export const useFetch = <T>(
  url: string | null,
  errorMessage?: string,
): UseFetchReturn<T> => {
  const [state, setState] = useState<FetchState<T>>({
    url: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json() as Promise<T>;
      })
      .then((data) => setState({ url, data, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.error(`Error fetching ${url}:`, err);
        const message = err instanceof Error ? err.message : "Unknown error";
        setState({ url, data: null, error: errorMessage ?? message });
      });

    return () => controller.abort();
  }, [url, errorMessage]);

  if (!url) return { data: null, loading: false, error: null };

  const done = state.url === url;
  return { data: state.data, loading: !done, error: done ? state.error : null };
};
