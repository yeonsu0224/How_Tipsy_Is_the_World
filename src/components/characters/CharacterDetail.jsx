import { useEffect } from "react";
import styles from "./CharacterDetail.module.css";

export function CharacterDetail({ detail, onClose, side = null }) {
  useEffect(() => {
    if (!detail) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detail, onClose]);

  if (!detail) return null;

  return (
    <article
      className={[
        styles.bubble,
        side === "left" ? styles.sideLeft : "",
        side === "right" ? styles.sideRight : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="dialog"
      aria-label={`${detail.label} 상세`}
      onClick={(event) => event.stopPropagation()}
    >
      <header className={styles.header}>
        <span className={styles.flag} aria-hidden="true">
          {detail.flag}
        </span>
        <div className={styles.heading}>
          <h2 className={styles.name}>{detail.label}</h2>
          <p className={styles.meta}>{detail.year}</p>
        </div>
        <strong className={styles.drunkValue} data-level={detail.drunkLevel}>
          {detail.drunkLabel}
        </strong>
        {onClose ? (
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="닫기"
          >
            ×
          </button>
        ) : null}
      </header>

      <p className={styles.body}>{detail.body}</p>
    </article>
  );
}
