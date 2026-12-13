import type { AdvancedArtist } from "../types/types";
import { useFetch } from "./useFetch";

interface UseArtistDetailsReturn {
  artist: AdvancedArtist | null;
  loading: boolean;
  error: string | null;
}

export const useArtistDetails = (
  spotifyId: string | undefined,
): UseArtistDetailsReturn => {
  const { data, loading, error } = useFetch<AdvancedArtist>(
    spotifyId ? `/api/artist/${spotifyId}` : null,
    "Failed to load artist details",
  );
  return { artist: data, loading, error };
};
