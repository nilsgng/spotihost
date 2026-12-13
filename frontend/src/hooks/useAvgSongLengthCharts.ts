import { useBucketChart, type UseBucketChartReturn } from "./useBucketChart";

export const useTotalAvgSongLength = (): UseBucketChartReturn =>
  useBucketChart("/charts/avg-song-length");
