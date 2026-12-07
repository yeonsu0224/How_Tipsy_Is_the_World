import styles from "./YearControls.module.css";

export function YearControls({
  year,
  title,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  onOpenYears,
  className,
}) {
  return (
    <div
      className={[styles.controls, className].filter(Boolean).join(" ")}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={styles.arrow}
        onClick={onPrev}
        disabled={!canGoPrev}
        aria-label="이전 연도"
      >
        <span aria-hidden="true">‹</span>
      </button>

      <div className={styles.yearBlock}>
        <button type="button" className={styles.year} onClick={onOpenYears} aria-label="연도 선택">
          {year}
        </button>
        {title ? <div className={styles.title}>{title}</div> : null}
      </div>

      <button
        type="button"
        className={styles.arrow}
        onClick={onNext}
        disabled={!canGoNext}
        aria-label="다음 연도"
      >
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}
