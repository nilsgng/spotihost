import { useDateRange } from "./useDateRange";
import type {
  PieBucket,
  UseBarChartFilters,
  PieChartEndpoint,
} from "../types/charts";
import { useFetch } from "./useFetch";

interface UsePieChartReturn {
  data: PieBucket[];
  loading: boolean;
  error: string | null;
  total: number;
}

export const chartFilterParams = (
  startUtcIso: string,
  endUtcIso: string,
  filters: UseBarChartFilters,
): string | null => {
  const start = filters.allTime ? "1950-01-01T00:00:00Z" : startUtcIso;
  const end = filters.allTime ? "2099-12-31T23:59:59Z" : endUtcIso;
  if (!start || !end) return null;

  const params = new URLSearchParams({ start, end });
  if (filters.artistId) params.append("artist_id", filters.artistId);
  if (filters.albumId) params.append("album_id", filters.albumId);
  if (filters.trackId) params.append("track_id", filters.trackId);
  return params.toString();
};

export const usePieChartData = (
  endpoint: PieChartEndpoint,
  filters: UseBarChartFilters = {},
): UsePieChartReturn => {
  const { startUtcIso, endUtcIso } = useDateRange();
  const params = chartFilterParams(startUtcIso, endUtcIso, filters);
  const { data, loading, error } = useFetch<{
    segments?: PieBucket[];
    total?: number;
  }>(params && `/api/charts/${endpoint}?${params}`);

  return {
    data: data?.segments ?? [],
    total: data?.total ?? 0,
    loading,
    error,
  };
};

// Convenience hooks for specific chart types

export const useSkipRateData = (
  filters: UseBarChartFilters = {},
): UsePieChartReturn => usePieChartData("skip-rate", filters);

export const useCompletionRateData = (
  filters: UseBarChartFilters = {},
): UsePieChartReturn => usePieChartData("completion-rate", filters);

export const usePlatformData = (
  filters: UseBarChartFilters = {},
): UsePieChartReturn => usePieChartData("platform", filters);

export const useContextData = (
  filters: UseBarChartFilters = {},
): UsePieChartReturn => usePieChartData("context", filters);
