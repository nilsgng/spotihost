import React from "react";
import Block from "./Block";
import { Skeleton } from "./Skeleton";
import type { CSSProperties } from "react";
import styles from "./ContentBlock.module.scss";

export interface ContentBlockProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  buttonLabel?: string;
  onButtonClick?: () => void;
  loading?: boolean;
  error?: string | null;
  style?: CSSProperties;
  className?: string;
  overflowVisible?: boolean;
}

const ContentBlock: React.FC<ContentBlockProps> = ({
  children,
  title,
  description,
  buttonLabel,
  onButtonClick,
  loading = false,
  error = null,
  style,
  className = "",
  overflowVisible = false,
}) => {
  let displayTitle = title;
  let displayChildren = children;

  if (error) {
    displayTitle = "Error";
    displayChildren = null;
  }

  if (loading) {
    displayTitle = title;
    displayChildren = (
      <div className="d-flex flex-column gap-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} />
        ))}
      </div>
    );
  }

  const handleClick = () => {
    if (!loading && onButtonClick) {
      onButtonClick();
    }
  };

  return (
    <Block fullWidth className={`${styles.section} ${className}`} style={style} overflowVisible={overflowVisible}>
      <div className="d-flex flex-column h-100 min-h-0">
        <div className="mb-3">
          <h2 className={`fs-6 mb-1 ${styles.title}`}>{displayTitle}</h2>
          {description && (
            <small className="text-custom-muted">{description}</small>
          )}
        </div>

        {displayChildren && (
          <div className="flex-grow-1 mb-3 d-flex flex-column min-h-0">{displayChildren}</div>
        )}

        {buttonLabel && onButtonClick && (
          <div className="d-flex justify-content-end">
            <button
              className={`btn-sm ${styles.actionButton}`}
              onClick={handleClick}
              disabled={loading}
            >
              {buttonLabel}
            </button>
          </div>
        )}
      </div>
    </Block>
  );
};

export default ContentBlock;
