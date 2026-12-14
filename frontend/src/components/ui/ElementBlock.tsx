import React from "react";
import { FaQuestion } from "react-icons/fa";
import { Link } from "react-router-dom";
import type { ArtistLink } from "../../types/types";
import styles from "./ElementBlock.module.scss";

interface ElementBlockProps {
  image?: string;
  title: string;
  title_url?: string;
  label?: ArtistLink[];
  stat?: string;
  className?: string;
  number?: number | string;
  fullWidth?: boolean;
}

const ElementBlock: React.FC<ElementBlockProps> = ({
  image,
  title,
  label,
  stat,
  title_url,
  number,
  className = "",
}) => {
  const artists = label?.map((artist, index) => (
    <React.Fragment key={artist.url || index}>
      {artist.url ? (
        <Link to={artist.url} className="hover-underline">
          {artist.name}
        </Link>
      ) : (
        <span>{artist.name}</span>
      )}
      {index < label.length - 1 && ", "}
    </React.Fragment>
  ));

  return (
    <div className={`${styles.row} ${className}`}>
      {number !== undefined && <div className={styles.rank}>{number}</div>}

      <div
        role="img"
        aria-label={image ? `${title} cover art` : "No cover art available"}
        className={styles.elementCover}
        style={image ? { backgroundImage: `url(${image})` } : undefined}
      >
        {!image && <FaQuestion aria-hidden="true" size={12} />}
      </div>

      <div className={styles.text}>
        {title_url ? (
          <Link to={title_url} className={`${styles.title} hover-underline`} title={title}>
            {title}
          </Link>
        ) : (
          <span className={styles.title} title={title}>
            {title}
          </span>
        )}
        {artists && artists.length > 0 && <div className={styles.label}>{artists}</div>}
      </div>

      {stat && <div className={styles.elementStat}>{stat}</div>}
    </div>
  );
};

export default ElementBlock;
