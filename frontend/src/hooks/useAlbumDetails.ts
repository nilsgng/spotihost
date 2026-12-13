import type { AdvancedAlbum } from "../types/types";
import { useFetch } from "./useFetch";

interface UseAlbumDetailsReturn {
  album: AdvancedAlbum | null;
  loading: boolean;
  error: string | null;
}

export const useAlbumDetails = (
  spotifyId: string | undefined,
): UseAlbumDetailsReturn => {
  const { data, loading, error } = useFetch<AdvancedAlbum>(
    spotifyId ? `/api/album/${spotifyId}` : null,
    "Failed to load album details",
  );
  return { album: data, loading, error };
};
