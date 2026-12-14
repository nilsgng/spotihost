import { useEffect, useId, useRef, type FC, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FaArrowLeft, FaChevronRight } from "react-icons/fa";
import styles from "./ListSheet.module.scss";

interface ListSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

export const ListSheet: FC<ListSheetProps> = ({ open, title, subtitle, onClose, children }) => {
  const titleId = useId();
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    backRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className={styles.header}>
        <button ref={backRef} type="button" className={styles.back} onClick={onClose} aria-label="Back">
          <FaArrowLeft aria-hidden="true" />
        </button>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
        </div>
      </div>
      <div className={styles.body}>{children}</div>
    </div>,
    document.body,
  );
};

interface ShowAllButtonProps {
  count: number;
  onClick: () => void;
}

export const ShowAllButton: FC<ShowAllButtonProps> = ({ count, onClick }) => (
  <button type="button" className={styles.showAll} onClick={onClick}>
    Show all {count}
    <FaChevronRight aria-hidden="true" size={12} />
  </button>
);
