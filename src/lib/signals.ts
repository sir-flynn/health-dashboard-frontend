import { useState } from "react";
import type { PhaseName } from "./pacer";

export interface Signals {
  sound: boolean;
  light: boolean;
  vibrate: boolean;
  /** Off shows a plain line instead of the boat and the sea. */
  boat: boolean;
}

const KEY = "hd-signals";
const DEFAULTS: Signals = { sound: true, light: true, vibrate: true, boat: true };

/** iPhone browsers have no vibration at all. */
export const canVibrate = typeof navigator.vibrate === "function" && navigator.maxTouchPoints > 0;

let audio: AudioContext | null = null;

export function readSignals(): Signals {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function useSignals(): [Signals, (patch: Partial<Signals>) => void] {
  const [signals, setSignals] = useState(readSignals);
  return [
    signals,
    (patch) => {
      const next = { ...signals, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      setSignals(next);
    },
  ];
}

/** Browsers only allow sound that starts from a tap, so call this in the tap. */
export function unlockAudio() {
  audio ??= new AudioContext();
  if (audio.state !== "running") void audio.resume();
}

function tone(from: number, to: number, seconds: number, volume: number) {
  if (!audio || audio.state !== "running") return;
  const start = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.linearRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.setValueAtTime(volume, start + Math.max(0.03, seconds - 0.05));
  gain.gain.linearRampToValueAtTime(0, start + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export function tick(signals: Signals) {
  if (signals.sound) tone(660, 660, 0.08, 0.25);
  if (signals.vibrate) buzz(60);
}

export function alarm(signals: Signals) {
  if (signals.sound) {
    tone(880, 880, 0.18, 0.4);
    window.setTimeout(() => tone(1175, 1175, 0.35, 0.4), 240);
  }
  if (signals.vibrate) buzz([250, 120, 250, 120, 500]);
}

/** The pitch climbs on the way up and falls on the way down. A move at the top has its own high note. */
export function phaseSound(phase: PhaseName, seconds: number, topMoves: boolean) {
  if (phase === "lift") tone(330, 660, seconds, 0.18);
  else if (phase === "top" && topMoves) tone(880, 880, seconds, 0.18);
  else if (phase === "lower") tone(660, 330, seconds, 0.1);
}

export function buzz(pattern: number | number[]) {
  if (canVibrate) navigator.vibrate(pattern);
}
