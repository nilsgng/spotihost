import { useEffect, useState } from "react";
import type { SearchResponse } from "../types/types";
import { useFetch } from "./useFetch";

interface UseSearchResult {
  results: SearchResponse | null;
  loading: boolean;
  error: string | null;
}

export const useSearch = (
  query: string,
  debounceMs: number = 300,
): UseSearchResult => {
  const trimmed = query.trim();
  const [debounced, setDebounced] = useState(trimmed);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(trimmed), debounceMs);
    return () => clearTimeout(timer);
  }, [trimmed, debounceMs]);

  const active = trimmed.length >= 2 && debounced.length >= 2;
  const { data, loading, error } = useFetch<SearchResponse>(
    active ? `/api/search?q=${encodeURIComponent(debounced)}` : null,
    "Search failed",
  );

  if (!active) return { results: null, loading: false, error: null };
  return { results: data, loading: loading || debounced !== trimmed, error };
};
