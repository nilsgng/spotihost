import React, { useMemo, useState } from "react";
import { DateRangeContext } from "../hooks/useDateRange";
import type { DateRangeKey } from "../types/charts";
import type { CustomRange } from "../utils/dateRange";

export const DateRangeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [selectedRange, setSelectedRange] = useState<DateRangeKey>("4w");
  const [customRange, setCustomRange] = useState<CustomRange | null>(null);
  const [timeZone] = useState<string>(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return tz || "UTC";
    } catch (e) {
      console.error("Could not detect timezone", e);
      return "UTC";
    }
  });

  const value = useMemo(
    () => ({
      selectedRange,
      setSelectedRange,
      customRange,
      setCustomRange: (range: CustomRange) => {
        setCustomRange(range);
        setSelectedRange("custom");
      },
      timeZone,
    }),
    [selectedRange, customRange, timeZone],
  );

  return (
    <DateRangeContext.Provider value={value}>
      {children}
    </DateRangeContext.Provider>
  );
};
