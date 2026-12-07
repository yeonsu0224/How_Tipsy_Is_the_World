import { useEffect } from "react";
import styles from "./MakerCredit.module.css";

export function MakerCredit({ open, onOpen, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  return (
    <>
      <button type="button" className={styles.trigger} onClick={onOpen}>
        How make this!?
      </button>
      {open ? (
        <div className={styles.backdrop} onClick={onClose}>
          <div
            className={styles.panel}
            role="dialog"
            aria-modal="true"
            aria-label="만든 사람"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.head}>
              <p className={styles.kicker}>How make this!?</p>
              <button type="button" className={styles.close} onClick={onClose} aria-label="닫기">
                ×
              </button>
            </div>
            <h2 className={styles.name}>정연수</h2>
            <p className={styles.school}>홍익대학교 디자인컨버전스학부</p>
            <p className={styles.course}>데이터 기반 디자인 스튜디오</p>
            <p className={styles.body}>
              세계는 지금 몇 잔째?는 WHO 1인당 알코올 소비량과 나라별 큰 사건을
              한 테이블에 앉혀 보여 주는 작업입니다. 캐릭터와 술병은 Rive,
              목소리는 ElevenLabs, 화면은 React와 Vite로 만들었습니다.
            </p>
            <ul className={styles.links}>
              <li>
                <a href="https://github.com/yeonsu0224" target="_blank" rel="noreferrer">
                  GitHub · yeonsu0224
                </a>
              </li>
              <li>
                <a href="mailto:yunsu0224@gmail.com">yunsu0224@gmail.com</a>
              </li>
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
