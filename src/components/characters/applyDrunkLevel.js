import { DRUNK_LEVEL_INDEX } from "../../constants/characters.js";

function getAnimationCount(artboard) {
  try {
    const raw =
      typeof artboard.animationCount === "function"
        ? artboard.animationCount()
        : artboard.animationCount;
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      return raw;
    }
  } catch {
    // probe below
  }

  let count = 0;
  while (count < 16) {
    try {
      if (!artboard.animationByIndex(count)) break;
      count += 1;
    } catch {
      break;
    }
  }
  return count;
}

/**
 * Rive export 순서:
 * 0 = normal (맨정신)
 * 1 = tipsy (알딸딸)
 * 2 = drunk (만취)
 */
function playAnimationByIndex(rive, index) {
  const artboard = rive.artboard;
  const runtime = rive.runtime;
  const animator = rive.animator;
  if (!artboard || !runtime || !animator) return false;

  const count = getAnimationCount(artboard);
  if (count <= 0) return false;

  const safeIndex = Math.max(0, Math.min(count - 1, index));

  try {
    rive.stop();
  } catch {
    try {
      animator.stop();
    } catch {
      // ignore
    }
  }

  animator.stateMachines.length = 0;
  animator.animations.length = 0;

  const linear = artboard.animationByIndex(safeIndex);
  if (!linear) return false;

  const wrapper = {
    animation: linear,
    artboard,
    playing: true,
    loopCount: 0,
    scrubTo: null,
    instance: new runtime.LinearAnimationInstance(linear, artboard),
    get name() {
      return this.animation.name;
    },
    get time() {
      return this.instance.time;
    },
    set time(value) {
      this.instance.time = value;
    },
    get loopValue() {
      return this.animation.loopValue;
    },
    get needsScrub() {
      return this.scrubTo !== null;
    },
    advance(time) {
      if (this.scrubTo === null) {
        this.instance.advance(time);
      } else {
        this.instance.time = this.scrubTo;
        this.scrubTo = null;
      }
    },
    apply(mix) {
      this.instance.apply(mix);
    },
    cleanup() {
      try {
        this.instance.delete();
      } catch {
        // ignore
      }
    },
  };

  try {
    wrapper.instance.time = 0;
  } catch {
    // ignore
  }
  wrapper.advance(0);
  wrapper.apply(1);
  animator.animations.push(wrapper);
  rive.play();
  return true;
}

export function applyAnimationIndex(rive, index) {
  if (!rive || index == null) return false;
  return playAnimationByIndex(rive, index);
}

export function applyDrunkLevel(rive, level) {
  if (!rive || !level) return false;
  const index = DRUNK_LEVEL_INDEX[String(level).toLowerCase()] ?? 0;
  return applyAnimationIndex(rive, index);
}

export function applyAnimationIndexWhenReady(rive, index, { attempts = 10 } = {}) {
  if (!rive || index == null) return () => {};

  let cancelled = false;
  let tries = 0;
  let frame = 0;

  const tick = () => {
    if (cancelled) return;
    tries += 1;
    const ok = applyAnimationIndex(rive, index);
    const count = rive.artboard ? getAnimationCount(rive.artboard) : 0;
    if (ok && count > index) return;
    if (tries >= attempts) return;
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}

export function applyDrunkLevelWhenReady(rive, level, { attempts = 10 } = {}) {
  if (!rive || !level) return () => {};

  let cancelled = false;
  let tries = 0;
  let frame = 0;

  const tick = () => {
    if (cancelled) return;
    tries += 1;
    const ok = applyDrunkLevel(rive, level);
    const count = rive.artboard ? getAnimationCount(rive.artboard) : 0;
    if (ok && count > 0) return;
    if (tries >= attempts) return;
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}
