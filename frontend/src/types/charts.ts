export type PresetRangeKey = "1d" | "1w" | "4w" | "3m" | "6m" | "1y" | "alltime";

export type DateRangeKey = PresetRangeKey | "custom";

export interface Bucket {
  label: string;
  value: number | null;
  start: string;
  end: string;
}

export interface ChartResponse {
  buckets: Bucket[];
}

export type BarChartCategory = "dayofweek" | "month" | "year";

export interface CategoricalBucket {
  label: string;
  value: number;
  key: string | number;
}

export interface CategoricalChartResponse {
  buckets: CategoricalBucket[];
  category: BarChartCategory;
  total: number;
}

export interface UseBarChartFilters {
  artistId?: string;
  albumId?: string;
  trackId?: string;
  allTime?: boolean;
}

export interface PieBucket {
  label: string;
  value: number;
  percentage: number;
  color?: string | undefined;
  [key: string]: unknown;
}

export interface PieChartResponse {
  segments: PieBucket[];
  total: number;
}

export type PieChartEndpoint =
  | "skip-rate"
  | "completion-rate"
  | "platform"
  | "context";

export interface PieChartConfig {
  endpoint: PieChartEndpoint;
  lightColor: string;
  darkColor: string;
  unknownColor?: string;
  customColors?: Record<string, string>; // Override colors for specific labels
  tooltipLabels?: Record<string, string>;
  loadingLabel: string;
  emptyMessage: string;
}

export interface HeatmapData {
  days: Record<string, number>;
  start_date: string;
  end_date: string;
}
