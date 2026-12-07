import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRiveFile } from "@rive-app/react-canvas";
import { RIVE_SRC } from "../../constants/characters.js";
import { YEAR_ENTRIES } from "../../constants/timeline.js";
import { useTimelineYear } from "../../hooks/useTimelineYear.js";
import { buildCharacterDetail } from "../../lib/buildCharacterDetail.js";
import { buildYearScene } from "../../lib/buildYearScene.js";
import {
  playCloseSound,
  playEnterSound,
  playWhoosh,
} from "../../lib/playEnterSound.js";
import {
  playCharacterReaction,
  playRoomCheers,
  preloadSfx,
  roomLevelForParty,
  startBackgroundMusic,
} from "../../lib/playSfx.js";
import { AbsentStrip } from "../characters/AbsentStrip.jsx";
import { CharacterDetail } from "../characters/CharacterDetail.jsx";
import { CharacterLineup } from "../characters/CharacterLineup.jsx";
import { Lights } from "../characters/Lights.jsx";
import { Table } from "../characters/Table.jsx";
import { MakerCredit } from "../credits/MakerCredit.jsx";
import { YearControls } from "../timeline/YearControls.jsx";
import { YearPicker } from "../timeline/YearPicker.jsx";
import { TitleOverlay } from "../title/TitleOverlay.jsx";
import { RoomBackground } from "./RoomBackground.jsx";
import styles from "./PartyScene.module.css";

const FADE_MS = 680;
const WIPE_MS = 460;
const COVER_HOLD_MS = 900;

function fadeDuration() {
  if (typeof window === "undefined") return FADE_MS;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FADE_MS;
}

export function PartyScene() {
  const { riveFile, status } = useRiveFile({ src: RIVE_SRC });
  const ready = status === "success" ? riveFile : null;
  const timeline = useTimelineYear(undefined, { keyboard: false });
  const { party, absent, drunkLevels } = timeline.scene;
  const [selectedId, setSelectedId] = useState(null);
  const [replayById, setReplayById] = useState({});
  const [anchor, setAnchor] = useState(null);
  const [titlePhase, setTitlePhase] = useState("intro");
  const [titleShown, setTitleShown] = useState(false);
  const [showEnterButton, setShowEnterButton] = useState(true);
  const [playToken, setPlayToken] = useState(0);
  const [revealToken, setRevealToken] = useState(0);
  const [holdCharacters, setHoldCharacters] = useState(false);
  const [coverSolid, setCoverSolid] = useState(false);
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [makerOpen, setMakerOpen] = useState(false);
  const stageRef = useRef(null);
  const seatRefs = useRef({});
  const pendingIndex = useRef(0);
  const cheersTimer = useRef(0);
  const titlePhaseRef = useRef(titlePhase);
  titlePhaseRef.current = titlePhase;

  const selectedDetail = useMemo(() => {
    if (!selectedId) return null;
    return buildCharacterDetail({
      characterId: selectedId,
      year: timeline.year,
      event: timeline.event,
      data: timeline.entry?.data,
      drunkLevel: drunkLevels[selectedId] ?? "normal",
    });
  }, [selectedId, timeline.year, timeline.event, timeline.entry, drunkLevels]);

  const selectedIsAbsent = useMemo(
    () => absent.some((character) => character.id === selectedId),
    [absent, selectedId],
  );

  const selectedIdRef = useRef(null);
  selectedIdRef.current = selectedId;

  const closeDetail = useCallback(() => {
    if (!selectedIdRef.current) return;
    playCloseSound();
    setSelectedId(null);
  }, []);

  useEffect(() => {
    preloadSfx();
  }, []);

  const selectCharacter = useCallback((id) => {
    playCharacterReaction({
      id,
      drunkLevel: drunkLevels[id] ?? "normal",
      absent: absent.some((character) => character.id === id),
    });
    setSelectedId(id);
    setReplayById((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + 1,
    }));
  }, [absent, drunkLevels]);

  const onSeatRef = useCallback((id, node) => {
    if (node) seatRefs.current[id] = node;
    else delete seatRefs.current[id];
  }, []);

  useEffect(() => {
    setSelectedId(null);
  }, [timeline.year]);

  const beginYearChange = useCallback(
    (nextIndex) => {
      if (titlePhaseRef.current !== "closed") return;
      if (nextIndex < 0 || nextIndex >= YEAR_ENTRIES.length) return;
      if (nextIndex === timeline.index) return;
      playWhoosh("in");
      const nextScene = buildYearScene(YEAR_ENTRIES[nextIndex]);
      const nextLevel = roomLevelForParty(nextScene.party, nextScene.drunkLevels);
      window.clearTimeout(cheersTimer.current);
      cheersTimer.current = window.setTimeout(() => playRoomCheers(nextLevel), 650);
      pendingIndex.current = nextIndex;
      setYearPickerOpen(false);
      setSelectedId(null);
      setCoverSolid(true);
      setTitlePhase("in");
    },
    [timeline.index],
  );

  const selectYear = useCallback(
    (year) => {
      const nextIndex = YEAR_ENTRIES.findIndex((entry) => entry.year === year);
      setYearPickerOpen(false);
      if (nextIndex < 0) return;
      beginYearChange(nextIndex);
    },
    [beginYearChange],
  );

  const dismissIntro = useCallback(() => {
    if (titlePhaseRef.current !== "intro") return;
    playEnterSound();
    startBackgroundMusic();
    playRoomCheers(roomLevelForParty(party, drunkLevels));
    setRevealToken((token) => token + 1);
    setTitlePhase("out");
  }, [party, drunkLevels]);

  useEffect(() => {
    if (titlePhase === "out") {
      setTitleShown(false);
      return undefined;
    }
    if (titlePhase !== "intro" && titlePhase !== "in") return undefined;
    setPlayToken((token) => token + 1);
    const frame = requestAnimationFrame(() => setTitleShown(true));
    return () => cancelAnimationFrame(frame);
  }, [titlePhase]);

  useEffect(() => {
    if (titlePhase !== "in") return undefined;
    const timer = window.setTimeout(() => {
      setHoldCharacters(true);
      timeline.goToIndex(pendingIndex.current);
      setTitlePhase("hold");
    }, WIPE_MS + 30);
    return () => window.clearTimeout(timer);
  }, [titlePhase, timeline.goToIndex]);

  useEffect(() => {
    if (titlePhase !== "hold") return undefined;
    const timer = window.setTimeout(() => {
      setHoldCharacters(false);
      setTitlePhase("out");
    }, COVER_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [titlePhase]);

  useEffect(() => {
    if (titlePhase !== "out") return undefined;
    if (coverSolid) playWhoosh("out");
    const timer = window.setTimeout(() => {
      setShowEnterButton(false);
      setCoverSolid(false);
      setTitlePhase("closed");
    }, (coverSolid ? WIPE_MS : fadeDuration()) + 40);
    return () => window.clearTimeout(timer);
  }, [titlePhase, coverSolid]);

  useEffect(() => {
    const onKeyDown = (keyboardEvent) => {
      if (yearPickerOpen || makerOpen) return;
      if (keyboardEvent.key === "ArrowLeft") {
        keyboardEvent.preventDefault();
        beginYearChange(timeline.index - 1);
      } else if (keyboardEvent.key === "ArrowRight") {
        keyboardEvent.preventDefault();
        beginYearChange(timeline.index + 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [beginYearChange, makerOpen, timeline.index, yearPickerOpen]);

  useLayoutEffect(() => {
    if (!selectedId) {
      setAnchor(null);
      return undefined;
    }

    const updateAnchor = () => {
      const stage = stageRef.current;
      const seat = seatRefs.current[selectedId];
      if (!stage || !seat) {
        setAnchor(null);
        return;
      }

      const stageBox = stage.getBoundingClientRect();
      const seatBox = seat.getBoundingClientRect();
      if (!stageBox.width || !stageBox.height) {
        setAnchor(null);
        return;
      }

      setAnchor({
        left: ((seatBox.left + seatBox.width / 2 - stageBox.left) / stageBox.width) * 100,
        top: ((seatBox.top - stageBox.top) / stageBox.height) * 100,
      });
    };

    updateAnchor();
    window.addEventListener("resize", updateAnchor);
    return () => window.removeEventListener("resize", updateAnchor);
  }, [selectedId, timeline.year, party, absent]);

  return (
    <main className={styles.viewport}>
      <div
        ref={stageRef}
        className={[
          styles.stage,
          titlePhase === "intro" || titlePhase === "in" ? styles.stageBlurred : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={closeDetail}
      >
        <RoomBackground className={styles.bg} />
        <Lights className={styles.lights} />
        <AbsentStrip
          className={styles.absent}
          characters={absent}
          riveFile={ready}
          drunkLevels={drunkLevels}
          year={timeline.year}
          selectedId={selectedId}
          replayById={replayById}
          animate={!holdCharacters}
          revealToken={revealToken}
          onSelectCharacter={selectCharacter}
          onSeatRef={onSeatRef}
          detail={selectedIsAbsent ? selectedDetail : null}
          onCloseDetail={closeDetail}
        />
        <CharacterLineup
          className={styles.characters}
          characters={party}
          riveFile={ready}
          drunkLevels={drunkLevels}
          year={timeline.year}
          selectedId={selectedId}
          replayById={replayById}
          animate={!holdCharacters}
          revealToken={revealToken}
          onSelectCharacter={selectCharacter}
          onSeatRef={onSeatRef}
        />
        <Table
          className={styles.table}
          characters={party}
          drunkLevels={drunkLevels}
        />
        <YearControls
          className={styles.yearControls}
          year={timeline.year}
          title={timeline.event?.title}
          canGoPrev={timeline.canGoPrev}
          canGoNext={timeline.canGoNext}
          onPrev={() => beginYearChange(timeline.index - 1)}
          onNext={() => beginYearChange(timeline.index + 1)}
          onOpenYears={() => {
            if (titlePhaseRef.current !== "closed") return;
            setMakerOpen(false);
            setYearPickerOpen(true);
          }}
        />
        {selectedDetail && anchor && !selectedIsAbsent ? (
          <div
            className={styles.detailAnchor}
            style={{ left: `${anchor.left}%`, top: `${anchor.top}%` }}
          >
            <CharacterDetail detail={selectedDetail} onClose={closeDetail} />
          </div>
        ) : null}
      </div>
      <MakerCredit
        open={makerOpen}
        onOpen={() => {
          if (titlePhaseRef.current !== "closed") return;
          setYearPickerOpen(false);
          setMakerOpen(true);
        }}
        onClose={() => setMakerOpen(false)}
      />
      {yearPickerOpen ? (
        <YearPicker
          years={timeline.years}
          currentYear={timeline.year}
          onSelect={selectYear}
          onClose={() => setYearPickerOpen(false)}
        />
      ) : null}
      {titlePhase !== "closed" ? (
        <TitleOverlay
          shown={titleShown}
          wipe={coverSolid ? (titlePhase === "out" ? "exit" : "on") : "off"}
          showEnterButton={showEnterButton}
          playToken={playToken}
          onEnter={dismissIntro}
        />
      ) : null}
    </main>
  );
}
