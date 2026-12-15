import { useEffect, useRef, useState, type FC, type RefObject } from "react";
import { createPortal } from "react-dom";
import { DayPicker, type DateRange } from "react-day-picker";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import {
  countDays,
  formatDay,
  formatRange,
  fromDateKey,
  toDateKey,
  type CustomRange,
} from "../../utils/dateRange";
import styles from "./DateRangeCalendar.module.scss";

const FIRST_MONTH = new Date(2008, 0);

interface DateRangeCalendarProps {
  initialRange: CustomRange | null;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onApply: (range: CustomRange) => void;
  onClose: (restoreFocus?: boolean) => void;
}

const getSummary = (range: DateRange | undefined): string => {
  if (!range?.from) return "Select a start date";
  if (!range.to) return `${formatDay(range.from)} – select an end date`;
  const days = countDays(range.from, range.to);
  return `${formatRange(range.from, range.to)} · ${days} ${days === 1 ? "day" : "days"}`;
};

const trapFocus = (panel: HTMLElement, e: KeyboardEvent) => {
  const focusable = [
    ...panel.querySelectorAll<HTMLElement>("button:enabled, select:enabled"),
  ].filter((el) => el.tabIndex >= 0);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  const isInside = panel.contains(active);

  if (e.shiftKey && (!isInside || active === first)) {
    e.preventDefault();
    last?.focus();
  } else if (!e.shiftKey && (!isInside || active === last)) {
    e.preventDefault();
    first?.focus();
  }
};

const DateRangeCalendar: FC<DateRangeCalendarProps> = ({
  initialRange,
  triggerRef,
  onApply,
  onClose,
}) => {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const panelRef = useRef<HTMLDivElement>(null);
  const [today] = useState(() => new Date());
  const [range, setRange] = useState<DateRange | undefined>(
    initialRange
      ? { from: fromDateKey(initialRange.from), to: fromDateKey(initialRange.to) }
      : undefined,
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onClose(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (!isMobile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && panelRef.current) trapFocus(panelRef.current, e);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobile]);

  const apply = () => {
    if (!range?.from || !range.to) return;
    onApply({ from: toDateKey(range.from), to: toDateKey(range.to) });
  };

  const panel = (
    <div
      ref={panelRef}
      className={`${styles.panel} ${isMobile ? styles.sheet : styles.popover}`}
      role="dialog"
      aria-modal={isMobile}
      aria-label="Select date range"
    >
      <DayPicker
        mode="range"
        required
        resetOnSelect
        autoFocus
        fixedWeeks
        showOutsideDays={false}
        weekStartsOn={1}
        captionLayout="dropdown"
        navLayout="after"
        startMonth={FIRST_MONTH}
        endMonth={today}
        defaultMonth={range?.to ?? today}
        disabled={{ after: today }}
        selected={range}
        onSelect={setRange}
        classNames={{
          months: styles.months,
          month: styles.month,
          month_caption: styles.caption,
          dropdowns: styles.dropdowns,
          dropdown_root: styles.dropdownRoot,
          dropdown: styles.dropdown,
          caption_label: styles.captionLabel,
          nav: styles.nav,
          button_previous: styles.navButton,
          button_next: styles.navButton,
          chevron: styles.chevron,
          month_grid: styles.grid,
          weekday: styles.weekday,
          day: styles.day,
          day_button: styles.dayButton,
          today: styles.today,
          disabled: styles.disabled,
          hidden: styles.hidden,
          range_start: styles.rangeStart,
          range_middle: styles.rangeMiddle,
          range_end: styles.rangeEnd,
        }}
      />
      <div className={styles.footer}>
        <span className={styles.summary} aria-live="polite">
          {getSummary(range)}
        </span>
        <button
          type="button"
          className={styles.apply}
          disabled={!range?.from || !range.to}
          onClick={apply}
        >
          Apply
        </button>
      </div>
    </div>
  );

  if (!isMobile) return panel;

  return createPortal(
    <>
      <div className={styles.backdrop} />
      {panel}
    </>,
    document.body,
  );
};

export default DateRangeCalendar;
