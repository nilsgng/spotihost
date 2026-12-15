import type { DateRangeKey } from "../types/charts";

export interface CustomRange {
  from: string;
  to: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const previousOffsetDays: Partial<Record<DateRangeKey, number>> = {
  "1d": 1,
  "1w": 7,
  "4w": 28,
  "3m": 90,
  "6m": 182,
  "1y": 365,
};

export const toDateKey = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const fromDateKey = (key: string): Date => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const getEndOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, -1);

export const countDays = (start: Date, end: Date): number => {
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endDay - startDay) / DAY_MS) + 1;
};

export const formatDay = (date: Date, withYear = true): string =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
  });

export const formatRange = (from: Date, to: Date): string => {
  if (toDateKey(from) === toDateKey(to)) return formatDay(to);
  const sameYear = from.getFullYear() === to.getFullYear();
  return `${formatDay(from, !sameYear)} – ${formatDay(to)}`;
};

export const getPreviousRange = (
  start: string,
  end: string,
  range: DateRangeKey,
): { start: string; end: string } => {
  const startDate = new Date(start);
  const endDate = new Date(end);

  if (range === "custom") {
    const days = countDays(startDate, endDate);
    startDate.setDate(startDate.getDate() - days);
    endDate.setDate(endDate.getDate() - days);
    return { start: startDate.toISOString(), end: endDate.toISOString() };
  }

  const offset = (previousOffsetDays[range] ?? 0) * DAY_MS;
  return {
    start: new Date(startDate.getTime() - offset).toISOString(),
    end: new Date(endDate.getTime() - offset).toISOString(),
  };
};
