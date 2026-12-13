import type { AdvancedTrack } from "../types/types";
import { useFetch } from "./useFetch";

interface UseTrackDetailsReturn {
  track: AdvancedTrack | null;
  loading: boolean;
  error: string | null;
}

export const useTrackDetails = (
  spotifyId: string | undefined,
): UseTrackDetailsReturn => {
  const { data, loading, error } = useFetch<AdvancedTrack>(
    spotifyId ? `/api/track/${spotifyId}` : null,
    "Failed to load track details",
  );
  return { track: data, loading, error };
};
