import { useBucketChart, type UseBucketChartReturn } from "./useBucketChart";

export const useTotalPlays = (): UseBucketChartReturn =>
  useBucketChart("/charts/plays");

export const useArtistPlays = (artistId: string | null): UseBucketChartReturn =>
  useBucketChart(artistId ? `/charts/plays/artist/${artistId}` : null);

export const useAlbumPlays = (albumId: string | null): UseBucketChartReturn =>
  useBucketChart(albumId ? `/charts/plays/album/${albumId}` : null);

export const useTrackPlays = (trackId: string | null): UseBucketChartReturn =>
  useBucketChart(trackId ? `/charts/plays/track/${trackId}` : null);
