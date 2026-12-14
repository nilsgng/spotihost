import React from "react";
import { FaArrowUp, FaArrowDown } from "react-icons/fa";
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
  loading?: boolean;
}

const StatBlock: React.FC<StatBlockProps> = ({
  imageUrl,
  title,
  value,
  change,
  label,
  url,
  loading = false,
}) => {
  const cover = imageUrl && (
    <div className={styles.cover} style={{ backgroundImage: `url(${imageUrl})` }} />
  );

  return (
    <div className={styles.stat}>
      {cover &&
        (url ? (
          <a href={url} target="_blank" rel="noreferrer">
            {cover}
          </a>
        ) : (
          cover
        ))}

      <div className={styles.body}>
        {title && title.trim() && <div className={styles.title}>{title}</div>}

        <div className={styles.value}>
          {loading ? (
            <Skeleton width="5rem" height="1.6rem" variant="text" />
          ) : (
            <>
              <span className={styles.truncate}>{value}</span>
              {change !== undefined && change !== 0 && (
                <span className={`${styles.meta} ${change > 0 ? styles.up : styles.down}`}>
                  {change > 0 ? <FaArrowUp size={9} /> : <FaArrowDown size={9} />}
                  {Math.abs(change)}
                </span>
              )}
              {label && <span className={styles.meta}>{label}</span>}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatBlock;
