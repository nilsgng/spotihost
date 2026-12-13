import { useBucketChart, type UseBucketChartReturn } from "./useBucketChart";

export const useTotalMinutes = (): UseBucketChartReturn =>
  useBucketChart("/charts/minutes");

export const useArtistMinutes = (
  artistId: string | null,
): UseBucketChartReturn =>
  useBucketChart(artistId ? `/charts/minutes/artist/${artistId}` : null);

export const useAlbumMinutes = (albumId: string | null): UseBucketChartReturn =>
  useBucketChart(albumId ? `/charts/minutes/album/${albumId}` : null);

export const useTrackMinutes = (trackId: string | null): UseBucketChartReturn =>
  useBucketChart(trackId ? `/charts/minutes/track/${trackId}` : null);
