import { DRUNK_LEVELS, SEAT_PRIORITY } from "../constants/characters.js";
import { prepareAudio, playTickSound, playCheersSound } from "./playEnterSound.js";
import { publicUrl } from "./publicUrl.js";

const GLASS_DELAY = 0.12;

const GLASS = {
  normal: { rate: 1, echo: 0, lowpass: 0 },
  tipsy: { rate: 1.08, echo: 0.08, lowpass: 0 },
  drunk: { rate: 0.86, echo: 0, lowpass: 900 },
};

const BGM_URL = encodeURI(publicUrl("/sfx/E's Jammy Jams - Hine Ma Tov.mp3"));
const BGM_VOLUME = 0.22;
const BGM_DUCK = 0.07;

const buffers = new Map();
let reactionToken = 0;
let reactionSources = [];
let roomSource = null;
let bgm = null;
let duckTimer = 0;

function voiceUrl(id, level) {
  return publicUrl(`/sfx/voices/${String(id).toLowerCase()}_${level}.mp3`);
}

function glassUrl(id) {
  return publicUrl(`/sfx/glasses/glass_${String(id).toLowerCase()}.mp3`);
}

function roomUrl(level) {
  return publicUrl(`/sfx/room/room_${level}.mp3`);
}

function loadBuffer(ctx, url) {
  const cached = buffers.get(url);
  if (cached) return cached;
  const pending = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(url);
      return response.arrayBuffer();
    })
    .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer));
  buffers.set(url, pending);
  pending.catch(() => {
    buffers.delete(url);
  });
  return pending;
}

/** 방에 앉은 사람 중 만취가 많으면 drunk, 알딸딸이 많으면 tipsy. */
export function roomLevelForParty(party, drunkLevels) {
  const counts = { normal: 0, tipsy: 0, drunk: 0 };
  for (const character of party ?? []) {
    const level = drunkLevels?.[character.id] ?? "normal";
    if (level in counts) counts[level] += 1;
  }
  if (counts.drunk > 0 && counts.drunk >= counts.tipsy && counts.drunk >= counts.normal) {
    return "drunk";
  }
  if (counts.tipsy > 0 && counts.tipsy >= counts.normal) return "tipsy";
  return "normal";
}

function ensureBgm() {
  if (bgm || typeof Audio === "undefined") return bgm;
  bgm = new Audio(BGM_URL);
  bgm.loop = true;
  bgm.preload = "auto";
  bgm.volume = BGM_VOLUME;
  return bgm;
}

/** 입장 클릭 안에서 호출해야 브라우저가 재생을 막지 않는다. */
export function startBackgroundMusic() {
  const track = ensureBgm();
  if (!track) return;
  const pending = track.play();
  if (pending) pending.catch(() => {});
}

function duckBackgroundMusic(ms = 2400) {
  if (!bgm) return;
  bgm.volume = BGM_DUCK;
  window.clearTimeout(duckTimer);
  duckTimer = window.setTimeout(() => {
    if (bgm) bgm.volume = BGM_VOLUME;
  }, ms);
}

export function preloadSfx() {
  ensureBgm();
  const sound = prepareAudio();
  if (!sound) return;
  const urls = [];
  for (const id of SEAT_PRIORITY) {
    urls.push(glassUrl(id));
    for (const level of DRUNK_LEVELS) urls.push(voiceUrl(id, level));
  }
  for (const level of DRUNK_LEVELS) urls.push(roomUrl(level));
  for (const url of urls) {
    loadBuffer(sound.ctx, url).catch(() => {});
  }
}

function startBuffer(ctx, buffer, { when, rate = 1, gain = 1, lowpass = 0, bucket }) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;

  const amp = ctx.createGain();
  amp.gain.value = gain;

  if (lowpass > 0) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    source.connect(filter);
    filter.connect(amp);
  } else {
    source.connect(amp);
  }

  amp.connect(ctx.destination);
  source.start(when);
  if (bucket) bucket.push(source);
  return source;
}

function stopReaction() {
  reactionToken += 1;
  for (const source of reactionSources) {
    try {
      source.stop();
    } catch {
      // already ended
    }
  }
  reactionSources = [];
}

/**
 * 클릭: 상태별 목소리 + 나라별 잔.
 * 잔만 속도로 상태를 나누고, 불참은 더 작고 먹먹하게.
 */
export function playCharacterReaction({ id, drunkLevel = "normal", absent = false }) {
  const sound = prepareAudio();
  if (!sound || !id) return;
  duckBackgroundMusic();
  const level = GLASS[drunkLevel] ? drunkLevel : "normal";
  stopReaction();
  const token = reactionToken;
  const bucket = [];
  reactionSources = bucket;

  const glass = GLASS[level];
  const absentGain = absent ? 0.42 : 1;
  const muffled = absent ? 1100 : 0;

  void (async () => {
    try {
      const [voice, glassBuffer] = await Promise.all([
        loadBuffer(sound.ctx, voiceUrl(id, level)),
        loadBuffer(sound.ctx, glassUrl(id)),
      ]);
      if (token !== reactionToken) return;
      const now = sound.ctx.currentTime;
      startBuffer(sound.ctx, voice, {
        when: now,
        gain: 0.92 * absentGain,
        lowpass: muffled,
        bucket,
      });
      const glassWhen = now + GLASS_DELAY;
      const glassLowpass = glass.lowpass || muffled;
      startBuffer(sound.ctx, glassBuffer, {
        when: glassWhen,
        rate: glass.rate,
        gain: 0.62 * absentGain,
        lowpass: glassLowpass,
        bucket,
      });
      if (glass.echo) {
        startBuffer(sound.ctx, glassBuffer, {
          when: glassWhen + glass.echo,
          rate: glass.rate,
          gain: 0.4 * absentGain,
          lowpass: glassLowpass,
          bucket,
        });
      }
    } catch {
      if (token === reactionToken) playTickSound();
    }
  })();
}

/** 연도가 바뀔 때 방 전체 짠. */
export function playRoomCheers(level = "normal") {
  const sound = prepareAudio();
  if (!sound) return;
  duckBackgroundMusic();
  const safeLevel = GLASS[level] ? level : "normal";
  if (roomSource) {
    try {
      roomSource.stop();
    } catch {
      // already ended
    }
    roomSource = null;
  }
  void loadBuffer(sound.ctx, roomUrl(safeLevel))
    .then((buffer) => {
      const source = startBuffer(sound.ctx, buffer, {
        when: sound.ctx.currentTime,
        gain: 0.8,
      });
      roomSource = source;
    })
    .catch(() => {
      playCheersSound();
    });
}
