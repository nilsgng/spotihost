import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { DateRangeKey, PresetRangeKey } from "../types/charts";
import {
  fromDateKey,
  getEndOfDay,
  toDateKey,
  type CustomRange,
} from "../utils/dateRange";

export interface DateRangeContextType {
  selectedRange: DateRangeKey;
  setSelectedRange: (range: PresetRangeKey) => void;
  customRange: CustomRange | null;
  customAppliedAt: Date | null;
  setCustomRange: (range: CustomRange) => void;
  timeZone: string;
}

export type DateRanges = Record<PresetRangeKey, { label: string; days: number }>;

export const dateRanges: DateRanges = {
  "1d": { label: "1D", days: 1 },
  "1w": { label: "1W", days: 7 },
  "4w": { label: "4W", days: 30 },
  "3m": { label: "3M", days: 91 },
  "6m": { label: "6M", days: 182 },
  "1y": { label: "1Y", days: 365 },
  alltime: { label: "All time", days: 9999 },
};

export const DateRangeContext = createContext<DateRangeContextType | undefined>(
  undefined,
);

export const useDateRange = () => {
  const context = useContext(DateRangeContext);
  if (!context) {
    throw new Error("useDateRange must be used within a DateRangeProvider");
  }

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setNow(new Date());
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const { startDate, endDate } = useMemo(() => {
    let end = now;
    let start: Date;

    switch (context.selectedRange) {
      case "1d":
        start = new Date(now);
        start.setMinutes(0, 0, 0);
        start.setHours(start.getHours() - 24);
        break;

      case "1w": {
        const midnight = getStartOfDayInTimezone(now, context.timeZone);
        start = new Date(midnight);
        start.setDate(start.getDate() - 6);
        break;
      }

      case "4w": {
        const midnight = getStartOfDayInTimezone(now, context.timeZone);
        start = new Date(midnight);
        start.setDate(start.getDate() - 29);
        break;
      }

      case "3m": {
        const midnight = getStartOfDayInTimezone(now, context.timeZone);
        start = new Date(midnight);
        start.setDate(start.getDate() - 89);
        break;
      }

      case "6m": {
        const midnight = getStartOfDayInTimezone(now, context.timeZone);
        start = new Date(midnight);
        start.setDate(start.getDate() - 179);
        break;
      }

      case "1y": {
        const midnight = getStartOfDayInTimezone(now, context.timeZone);
        start = new Date(midnight);
        start.setDate(1);
        start.setMonth(start.getMonth() - 11);
        break;
      }

      case "alltime":
        start = new Date("2000-01-01T00:00:00Z");
        break;

      case "custom": {
        const { from, to } = context.customRange ?? {
          from: toDateKey(now),
          to: toDateKey(now),
        };
        const endOfRange = getEndOfDay(fromDateKey(to));
        start = fromDateKey(from);
        const appliedAt = context.customAppliedAt;
        const latest = appliedAt && appliedAt > now ? appliedAt : now;
        end = endOfRange < latest ? endOfRange : latest;
        break;
      }

      default:
        start = new Date(now);
        start.setDate(start.getDate() - 7);
    }

    return { startDate: start, endDate: end };
  }, [
    context.selectedRange,
    context.customRange,
    context.customAppliedAt,
    context.timeZone,
    now,
  ]);

  const startUtcIso = useMemo(() => startDate.toISOString(), [startDate]);
  const endUtcIso = useMemo(() => endDate.toISOString(), [endDate]);

  return {
    selectedRange: context.selectedRange,
    setSelectedRange: context.setSelectedRange,
    customRange: context.customRange,
    setCustomRange: context.setCustomRange,
    startDate,
    endDate,
    startUtcIso,
    endUtcIso,
    timeZone: context.timeZone,
  };
};

const getStartOfDayInTimezone = (date: Date, tzId: string): Date => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: tzId,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const dateString = formatter.format(date);
  const parts = dateString.split("-");
  const year = parseInt(parts[0]);
  const month = parseInt(parts[1]) - 1;
  const day = parseInt(parts[2]);

  const targetNowParts = new Intl.DateTimeFormat("en-US", {
    timeZone: tzId,
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(date);

  const getPart = (type: string) =>
    parseInt(targetNowParts.find((p) => p.type === type)?.value || "0");
  const targetHour = getPart("hour");
  const targetMinute = getPart("minute");

  const utcHour = date.getUTCHours();
  const utcMinute = date.getUTCMinutes();
  const currentOffsetMinutes =
    utcHour * 60 + utcMinute - (targetHour * 60 + targetMinute);

  const utcMidnight = new Date(Date.UTC(year, month, day, 0, 0, 0));
  utcMidnight.setMinutes(utcMidnight.getMinutes() + currentOffsetMinutes);

  return utcMidnight;
};
