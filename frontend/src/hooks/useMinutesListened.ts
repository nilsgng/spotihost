import { useFetch } from "./useFetch";

interface UseMinutesListenedReturn {
  value: number;
  loading: boolean;
  error: string | null;
}

export const useMinutesListened = (
  start: string,
  end: string,
): UseMinutesListenedReturn => {
  const { data, loading, error } = useFetch<{ minutes_listened?: number }>(
    `/api/stats/minutes?${new URLSearchParams({ start, end })}`,
    "Failed to load minutes listened",
  );
  return { value: data?.minutes_listened ?? 0, loading, error };
};
