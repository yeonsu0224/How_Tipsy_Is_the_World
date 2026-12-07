let audioContext;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext) audioContext = new AudioCtx();
  return audioContext;
}

export function prepareAudio() {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, now: ctx.currentTime };
}

function beginSound() {
  return prepareAudio();
}

function tone({ ctx, now, type, from, to, peak, attack, release, destination }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), now + release);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + release);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(now);
  osc.stop(now + release + 0.02);
}

/** 입장 버튼을 눌렀을 때 짧게 울리는 소리 */
export function playEnterSound() {
  const sound = beginSound();
  if (!sound) return;
  const { ctx, now } = sound;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, now);
  master.connect(ctx.destination);

  const tone = ctx.createOscillator();
  const toneGain = ctx.createGain();
  tone.type = "sine";
  tone.frequency.setValueAtTime(698, now);
  tone.frequency.exponentialRampToValueAtTime(466, now + 0.24);
  toneGain.gain.setValueAtTime(0.0001, now);
  toneGain.gain.exponentialRampToValueAtTime(0.22, now + 0.018);
  toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  tone.connect(toneGain);
  toneGain.connect(master);
  tone.start(now);
  tone.stop(now + 0.44);

  const knock = ctx.createOscillator();
  const knockGain = ctx.createGain();
  knock.type = "triangle";
  knock.frequency.setValueAtTime(196, now);
  knockGain.gain.setValueAtTime(0.0001, now);
  knockGain.gain.exponentialRampToValueAtTime(0.16, now + 0.006);
  knockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  knock.connect(knockGain);
  knockGain.connect(master);
  knock.start(now);
  knock.stop(now + 0.1);
}

/** 캐릭터를 눌렀을 때의 짧은 띡 */
export function playTickSound() {
  const sound = beginSound();
  if (!sound) return;
  const { ctx, now } = sound;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.7, now);
  master.connect(ctx.destination);
  tone({
    ctx,
    now,
    type: "square",
    from: 1480,
    to: 880,
    peak: 0.07,
    attack: 0.004,
    release: 0.045,
    destination: master,
  });
}

/** 상세 카드를 닫을 때 */
export function playCloseSound() {
  const sound = beginSound();
  if (!sound) return;
  const { ctx, now } = sound;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.55, now);
  master.connect(ctx.destination);
  tone({
    ctx,
    now,
    type: "sine",
    from: 740,
    to: 320,
    peak: 0.1,
    attack: 0.006,
    release: 0.09,
    destination: master,
  });
}

/** 사선이 스쳐 지나갈 때의 사악. direction이 out이면 빠져나가는 방향. */
export function playWhoosh(direction = "in") {
  const sound = beginSound();
  if (!sound) return;
  const { ctx, now } = sound;
  const duration = 0.42;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(0.85, now);
  const from = direction === "out" ? 2400 : 320;
  const to = direction === "out" ? 380 : 2600;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.42, now + 0.07);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  source.stop(now + duration + 0.02);
}

/** 타이틀 잔이 부딪힐 때의 짠 */
export function playCheersSound() {
  const sound = beginSound();
  if (!sound) return;
  const { ctx, now } = sound;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.8, now);
  master.connect(ctx.destination);

  tone({
    ctx,
    now,
    type: "sine",
    from: 1760,
    to: 1320,
    peak: 0.16,
    attack: 0.003,
    release: 0.16,
    destination: master,
  });
  tone({
    ctx,
    now: now + 0.045,
    type: "triangle",
    from: 2340,
    to: 1560,
    peak: 0.1,
    attack: 0.002,
    release: 0.12,
    destination: master,
  });
}
