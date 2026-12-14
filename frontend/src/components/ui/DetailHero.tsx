import type { FC, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";
import styles from "./DetailHero.module.scss";

interface DetailHeroProps {
  image?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  meta: { label: string; value: ReactNode }[];
  extra?: ReactNode;
  roundOnMobile?: boolean;
}

const DetailHero: FC<DetailHeroProps> = ({ image, title, subtitle, actions, meta, extra, roundOnMobile }) => {
  const navigate = useNavigate();

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/dashboard");
  };

  return (
    <header className={styles.hero}>
      {image && (
        <div className={styles.backdrop} style={{ backgroundImage: `url(${image})` }} aria-hidden="true" />
      )}
      <button type="button" className={styles.back} onClick={goBack} aria-label="Back">
        <FaArrowLeft aria-hidden="true" />
      </button>

      <div className={styles.layout}>
        {image && (
          <img src={image} alt="" className={`${styles.cover} ${roundOnMobile ? styles.round : ""}`} />
        )}
        <div className={styles.info}>
          <div className={styles.titleRow}>
            <div className={styles.titleBlock}>
              <h1 className={styles.title}>{title}</h1>
              {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
            </div>
            {actions && <div className={styles.actions}>{actions}</div>}
          </div>
          <dl className={styles.meta}>
            {meta.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {extra && <div className={styles.extra}>{extra}</div>}
        </div>
      </div>
    </header>
  );
};

export default DetailHero;
