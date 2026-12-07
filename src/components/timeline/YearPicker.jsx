import { useEffect } from "react";
import styles from "./YearPicker.module.css";

export function YearPicker({ years, currentYear, onSelect, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label="연도 선택"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.head}>
          <p className={styles.heading}>연도</p>
          <button type="button" className={styles.close} onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>
        <div className={styles.grid}>
          {years.map((entry) => {
            const selected = entry.year === currentYear;
            const label = entry.major
              ? `${entry.year}, ${entry.event.title}`
              : String(entry.year);
            return (
              <button
                key={entry.year}
                type="button"
                className={[
                  styles.year,
                  selected ? styles.selected : "",
                  entry.major ? styles.major : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={selected ? "true" : undefined}
                aria-label={label}
                title={entry.major ? entry.event.title : undefined}
                onClick={() => onSelect(entry.year)}
              >
                <span>{entry.year}</span>
                {entry.major ? (
                  <span className={styles.mark} aria-hidden="true">
                    !
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
