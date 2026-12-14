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
    displayChildren = (
      <div className="d-flex flex-column gap-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <Block
      fullWidth
      className={`${styles.section} ${className}`}
      style={style}
      overflowVisible={overflowVisible}
    >
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{displayTitle}</h2>
          {description && <small className={styles.description}>{description}</small>}
        </div>
        {buttonLabel && onButtonClick && (
          <button
            className={styles.actionButton}
            onClick={() => !loading && onButtonClick()}
            disabled={loading}
          >
            {buttonLabel}
          </button>
        )}
      </div>

      {displayChildren && <div className="flex-grow-1 d-flex flex-column min-h-0">{displayChildren}</div>}
    </Block>
  );
};

export default ContentBlock;
