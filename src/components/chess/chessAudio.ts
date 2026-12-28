/**
 * Subtle procedural ASMR audio feedback for the obsidian ceramic chess portfolio.
 * Soft ceramic clack on hover/select + low warm ambient hum when a frosted-glass drawer opens.
 * Strictly OFF by default until the user toggles sound on.
 */

const STORAGE_KEY = 'obsidian_chess_audio_enabled';

let audioCtx: AudioContext | null = null;
let soundEnabled = false;
let ambientNodes: { osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;

if (typeof window !== 'undefined') {
  try {
    soundEnabled = window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    soundEnabled = false;
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isChessSoundEnabled(): boolean {
  return soundEnabled;
}

export function setChessSoundEnabled(enabled: boolean): boolean {
  soundEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage errors
    }
  }
  if (!enabled) {
    stopAmbientHum();
  } else {
    playCeramicHover();
  }
  return soundEnabled;
}

/** Delicate matte-ceramic micro-click on hover */
export function playCeramicHover(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1450, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.038);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1200, now);
  filter.Q.setValueAtTime(2.6, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

/** Weighted ceramic clack + warm ambient hum when diving into a section drawer */
export function playDrawerOpen(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Tactile ceramic base thud
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(240, now);
  body.frequency.exponentialRampToValueAtTime(78, now + 0.14);

  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.linearRampToValueAtTime(0.14, now + 0.006);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

  body.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  body.start(now);
  body.stop(now + 0.22);

  // Subtle high ceramic snap transient
  const snap = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snap.type = 'triangle';
  snap.frequency.setValueAtTime(1950, now);
  snap.frequency.exponentialRampToValueAtTime(780, now + 0.028);

  snapGain.gain.setValueAtTime(0.0001, now);
  snapGain.gain.linearRampToValueAtTime(0.045, now + 0.002);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

  snap.connect(snapGain);
  snapGain.connect(ctx.destination);
  snap.start(now);
  snap.stop(now + 0.04);

  // Start soft low ambient hum while drawer is open
  stopAmbientHum();
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const humGain = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(65.4, now); // C2
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(98.0, now); // G2

  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(220, now);

  humGain.gain.setValueAtTime(0.0001, now);
  humGain.gain.exponentialRampToValueAtTime(0.022, now + 0.55);

  osc1.connect(lp);
  osc2.connect(lp);
  lp.connect(humGain);
  humGain.connect(ctx.destination);
  osc1.start(now);
  osc2.start(now);
  ambientNodes = { osc1, osc2, gain: humGain };
}

export function stopAmbientHum(): void {
  if (!ambientNodes || !audioCtx) return;
  const now = audioCtx.currentTime;
  const { osc1, osc2, gain } = ambientNodes;
  ambientNodes = null;
  try {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    osc1.stop(now + 0.38);
    osc2.stop(now + 0.38);
  } catch {
    // Ignore already stopped oscillators
  }
}

/** Soft return settle when zooming back out to the full board */
export function playDrawerClose(): void {
  stopAmbientHum();
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}
