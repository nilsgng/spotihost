import { useBucketChart, type UseBucketChartReturn } from "./useBucketChart";

export const useTotalAlbumYear = (): UseBucketChartReturn =>
  useBucketChart("/charts/album-year");
