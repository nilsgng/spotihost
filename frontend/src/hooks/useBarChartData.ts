import { useDateRange } from "./useDateRange";
import type {
  BarChartCategory,
  CategoricalBucket,
  UseBarChartFilters,
} from "../types/charts";
import { useFetch } from "./useFetch";
import { chartFilterParams } from "./usePieChartData";

interface UseBarChartReturn {
  data: CategoricalBucket[];
  loading: boolean;
  error: string | null;
  total: number;
}

export const useBarChartData = (
  category: BarChartCategory,
  filters: UseBarChartFilters = {},
): UseBarChartReturn => {
  const { startUtcIso, endUtcIso } = useDateRange();
  const params = chartFilterParams(startUtcIso, endUtcIso, filters);
  const { data, loading, error } = useFetch<{
    buckets?: CategoricalBucket[];
    total?: number;
  }>(params && `/api/charts/plays/categorical/${category}?${params}`);

  return {
    data: data?.buckets ?? [],
    total: data?.total ?? 0,
    loading,
    error,
  };
};

// Specialized hooks for convenience
export const useDayOfWeekData = (filters?: UseBarChartFilters) =>
  useBarChartData("dayofweek", filters);

export const useMonthData = (filters?: UseBarChartFilters) =>
  useBarChartData("month", filters);

export const useYearData = (filters?: UseBarChartFilters) =>
  useBarChartData("year", filters);
