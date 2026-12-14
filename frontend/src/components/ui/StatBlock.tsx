import React from "react";
import { FaArrowUp, FaArrowDown } from "react-icons/fa";
import Block from "./Block";
import { Skeleton } from "./Skeleton";
import styles from "./StatBlock.module.scss";

interface StatBlockProps {
  icon?: React.ReactNode;
  imageUrl?: string;
  title?: string;
  value: React.ReactNode;
  change?: number;
  label?: string;
  url?: string | null;
  fixedHeight?: boolean;
  loading?: boolean;
  extra?: React.ReactNode;
}

const StatBlock: React.FC<StatBlockProps> = ({
  icon,
  imageUrl,
  title,
  value,
  change,
  label,
  url,
  fixedHeight = false,
  loading = false,
  extra,
}) => {
  const hasTitle = Boolean(title && title.trim());

  const changeColor =
    change !== undefined
      ? change > 0
        ? "text-custom-success"
        : "text-custom-danger"
      : "text-custom-success";

  const baseClasses = `${styles.iconSquare} d-flex align-items-center justify-content-center`;

  const renderVisual = () => {
    if (!imageUrl && !icon && !loading) return null;

    if (loading) {
      if (icon) {
        const content = (
          <div className={`${baseClasses} rounded text-custom-success`}>
            {icon}
          </div>
        );

        return url ? (
          <a
            href={url}
            aria-label={title ? `${title}: open in Spotify` : "Open in Spotify"}
            target="_blank"
            rel="noreferrer"
            className="text-decoration-none"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </a>
        ) : (
          content
        );
      }

      return (
        <Skeleton
          variant="rectangular"
          width="2.5rem"
          height="2.5rem"
          className="rounded-2"
        />
      );
    }

    const content = imageUrl ? (
      <div
        className={`${baseClasses} rounded-2 ${styles.statImage}`}
        style={{ backgroundImage: `url(${imageUrl})` }}
      />
    ) : (
      <div className={`${baseClasses} rounded text-custom-success`}>
        {icon}
      </div>
    );

    return url ? (
      <a
        href={url}
        aria-label={title ? `${title}: open in Spotify` : "Open in Spotify"}
        target="_blank"
        rel="noreferrer"
        className="text-decoration-none"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </a>
    ) : (
      content
    );
  };

  return (
    <Block className={`${styles.statBlockWrapper} h-100`}>
      <div className="d-flex align-items-center gap-3">
        {renderVisual()}

        <div
          className={[
            fixedHeight ? styles.statFixed : styles.statContent,
            fixedHeight && !hasTitle ? styles.noTitle : "",
          ].filter(Boolean).join(" ")}
        >
          {hasTitle ? (
            <div className={`text-custom-muted f-5 ${styles.statTitle} ${extra ? styles.titleRow : ""}`}>
              <span className={styles.statTextTruncate}>{title}</span>
              {extra && <span className={`${styles.titleExtra} ${styles.hideOnMobile}`}>{extra}</span>}
            </div>
          ) : fixedHeight ? (
            <div className={`${styles.statTitle} ${styles.titlePlaceholder}`} aria-hidden />
          ) : null}

          <div className={styles.statValue}>
            {loading ? (
              <Skeleton width="100px" height="32px" variant="text" />
            ) : (
              <>
                <span className={styles.statTextTruncate}>{value}</span>

                {change !== undefined && change !== 0 && (
                  <span className={`${changeColor} fs-6 ${styles.hideOnMobile}`}>
                    {change > 0 ? (
                      <FaArrowUp size={12} />
                    ) : (
                      <FaArrowDown size={12} />
                    )}{" "}
                    {Math.abs(change)}
                  </span>
                )}

                {label && (
                  <span className={`text-custom-muted fs-6 ms-2 ${styles.hideOnMobile}`}>{label}</span>
                )}
              </>
            )}
          </div>

        </div>
      </div>
    </Block>
  );
};

export default StatBlock;
