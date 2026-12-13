import React, { useMemo, useState } from "react";
import { DateRangeContext, type DateRangeKey } from "../hooks/useDateRange";

export const DateRangeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [selectedRange, setSelectedRange] = useState<DateRangeKey>("4w");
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
      timeZone,
    }),
    [selectedRange, timeZone],
  );

  return (
    <DateRangeContext.Provider value={value}>
      {children}
    </DateRangeContext.Provider>
  );
};
