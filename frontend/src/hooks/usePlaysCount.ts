import { useState, useEffect } from "react";
import type { DateRangeKey } from "../types/charts";
import { getPreviousRange } from "../utils/dateRange";

interface UsePlaysCountReturn {
  listensCount: number;
  previousPlaysCount: number;
  loading: boolean;
  error: string | null;
}

export const usePlaysCount = (
  start: string,
  end: string,
  timeRange: DateRangeKey,
): UsePlaysCountReturn => {
  const [listensCount, setListensCount] = useState<number>(0);
  const [previousPlaysCount, setPreviousPlaysCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchListensCount = async (s: string, e: string): Promise<number> => {
      try {
        const response = await fetch(
          `/api/stats/count?start=${encodeURIComponent(s)}&end=${encodeURIComponent(e)}`,
        );
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.plays_count || data.count || 0;
      } catch (error) {
        console.error("Error fetching listened plays:", error);
        return 0;
      }
    };

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const previous = getPreviousRange(start, end, timeRange);

        const [currentCount, prevCount] = await Promise.all([
          fetchListensCount(start, end),
          fetchListensCount(previous.start, previous.end),
        ]);

        setListensCount(currentCount);
        setPreviousPlaysCount(prevCount);
      } catch (err) {
        setError("Failed to load play stats");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [start, end, timeRange]);

  return { listensCount, previousPlaysCount, loading, error };
};
