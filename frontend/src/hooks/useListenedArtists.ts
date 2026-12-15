import { useState, useEffect } from "react";
import type { DateRangeKey } from "../types/charts";
import { getPreviousRange } from "../utils/dateRange";

interface UseListenedArtistsReturn {
  artistCount: number;
  previousArtistCount: number;
  loading: boolean;
  error: string | null;
}

export const useListenedArtists = (
  start: string,
  end: string,
  timeRange: DateRangeKey,
): UseListenedArtistsReturn => {
  const [artistCount, setArtistCount] = useState<number>(0);
  const [previousArtistCount, setPreviousArtistCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchListenedArtists = async (
      s: string,
      e: string,
    ): Promise<number> => {
      try {
        const response = await fetch(
          `/api/stats/artists?start=${encodeURIComponent(s)}&end=${encodeURIComponent(e)}`,
        );
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.artist_count;
      } catch (error) {
        console.error("Error fetching listened artists:", error);
        return 0;
      }
    };

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const previous = getPreviousRange(start, end, timeRange);

        const [currentCount, prevCount] = await Promise.all([
          fetchListenedArtists(start, end),
          fetchListenedArtists(previous.start, previous.end),
        ]);

        setArtistCount(currentCount);
        setPreviousArtistCount(prevCount);
      } catch (err) {
        setError("Failed to load artist stats");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [start, end, timeRange]);

  return { artistCount, previousArtistCount, loading, error };
};
