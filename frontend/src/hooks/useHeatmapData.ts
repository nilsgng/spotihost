import type { HeatmapData } from "../types/charts";
import { useFetch } from "./useFetch";

interface UseHeatmapDataReturn {
  data: HeatmapData | null;
  loading: boolean;
  error: string | null;
}

export const useHeatmapData = (): UseHeatmapDataReturn => {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return useFetch<HeatmapData>(
    `/api/charts/heatmap?${new URLSearchParams({ timezone: timeZone })}`,
  );
};
