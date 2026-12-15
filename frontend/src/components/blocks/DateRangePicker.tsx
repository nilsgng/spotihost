import React, { lazy, Suspense, useCallback, useRef, useState } from "react";
import { FaRegCalendarAlt } from "react-icons/fa";
import styles from "./DateRangePicker.module.scss";
import { useDateRange, dateRanges } from "../../hooks/useDateRange";
import type { PresetRangeKey } from "../../types/charts";
import {
  formatRange,
  fromDateKey,
  type CustomRange,
} from "../../utils/dateRange";

const DateRangeCalendar = lazy(() => import("./DateRangeCalendar"));

const DateRangePicker: React.FC = () => {
  const { selectedRange, setSelectedRange, customRange, setCustomRange } =
    useDateRange();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const apply = (range: CustomRange) => {
    setCustomRange(range);
    close();
  };

  const isCustom = selectedRange === "custom" && customRange !== null;
  const customLabel = isCustom
    ? formatRange(fromDateKey(customRange.from), fromDateKey(customRange.to))
    : null;

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        {Object.entries(dateRanges).map(([key, { label }]) => (
          <React.Fragment key={key}>
            {key === "alltime" && (
              <span className={styles.dateRangeSeparator}>|</span>
            )}
            <button
              className={`btn ${
                selectedRange === key ? "btn-primary" : "btn-outline-custom"
              }`}
              onClick={() => setSelectedRange(key as PresetRangeKey)}
            >
              {key === "alltime" ? (
                <>
                  <span className={styles.fullLabel}>{label}</span>
                  <span className={styles.shortLabel}>ALL</span>
                </>
              ) : (
                label
              )}
            </button>
          </React.Fragment>
        ))}
        <button
          ref={triggerRef}
          type="button"
          className={`btn ${isCustom ? "btn-primary" : "btn-outline-custom"} ${styles.trigger}`}
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={
            customLabel ? `Custom date range: ${customLabel}` : "Custom date range"
          }
          title="Custom date range"
        >
          <FaRegCalendarAlt aria-hidden="true" />
          {customLabel && <span className={styles.fullLabel}>{customLabel}</span>}
        </button>
      </div>

      {customLabel && <div className={styles.mobileRange}>{customLabel}</div>}

      {open && (
        <Suspense fallback={null}>
          <DateRangeCalendar
            initialRange={customRange}
            triggerRef={triggerRef}
            onApply={apply}
            onClose={close}
          />
        </Suspense>
      )}
    </div>
  );
};

export default DateRangePicker;
