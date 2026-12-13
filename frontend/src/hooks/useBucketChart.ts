import { useDateRange } from "./useDateRange";
import type { Bucket } from "../types/charts";
import { useFetch } from "./useFetch";

export interface UseBucketChartReturn {
  data: Bucket[];
  loading: boolean;
  error: string | null;
}

export const useBucketChart = (
  endpoint: string | null,
): UseBucketChartReturn => {
  const { selectedRange, startUtcIso, endUtcIso, timeZone } = useDateRange();

  const url =
    endpoint && selectedRange && startUtcIso && endUtcIso
      ? `/api${endpoint}?${new URLSearchParams({
          start: startUtcIso,
          end: endUtcIso,
          range_key: selectedRange,
          timezone: timeZone,
        })}`
      : null;

  const { data, loading, error } = useFetch<{ buckets?: Bucket[] }>(url);
  return { data: data?.buckets ?? [], loading, error };
};
