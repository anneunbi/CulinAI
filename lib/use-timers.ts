import { useCallback, useEffect, useRef, useState } from 'react';

export interface Timer {
  left: number;
  /** When a running timer ends, in milliseconds. null while paused. */
  end: number | null;
}
type Timers = Record<number, Timer>;

/** Moves running timers on to `now`. Uses the clock, so a sleeping phone doesn't lose time. */
export function advance(timers: Timers, now: number): { timers: Timers; finished: number[] } {
  const finished: number[] = [];
  let changed = false;
  const next: Timers = {};
  for (const [key, timer] of Object.entries(timers)) {
    const step = Number(key);
    if (timer.end === null) {
      next[step] = timer;
      continue;
    }
    const left = Math.max(0, Math.ceil((timer.end - now) / 1000));
    if (left === 0) finished.push(step);
    if (left !== timer.left) changed = true;
    next[step] = left === 0 ? { left: 0, end: null } : left === timer.left ? timer : { ...timer, left };
  }
  return changed || finished.length ? { timers: next, finished } : { timers, finished };
}

/** Countdown timers for the steps of one recipe. They survive a reload of the page. */
export function useTimers(recipeId: string) {
  const key = `culinai.timers.${recipeId}`;
  const [timers, setTimers] = useState<Timers>({});
  const latest = useRef(timers);
  const audio = useRef<AudioContext | null>(null);

  const put = useCallback((next: Timers) => {
    latest.current = next;
    setTimers(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Without storage the timers still run while the page is open.
    }
  }, [key]);

  const ring = useCallback(() => {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
    const context = audio.current;
    if (!context) return;
    void context.resume();
    for (const at of [0, 0.35, 0.7, 1.4, 1.75, 2.1]) {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.25, context.currentTime + at);
      volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + at + 0.28);
      tone.connect(volume).connect(context.destination);
      tone.start(context.currentTime + at);
      tone.stop(context.currentTime + at + 0.3);
    }
  }, []);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (stored && typeof stored === 'object') put(stored as Timers);
    } catch {
      // Start without timers.
    }
    const tick = setInterval(() => {
      const { timers: next, finished } = advance(latest.current, Date.now());
      if (next !== latest.current) put(next);
      if (finished.length) ring();
    }, 250);
    return () => clearInterval(tick);
  }, [key, put, ring]);

  useEffect(() => () => void audio.current?.close().catch(() => {}), []);

  /** Starts, pauses, resumes, or resets a finished timer. */
  const toggle = useCallback((step: number, full: number) => {
    // Browsers only allow sound that is set up by a tap.
    if (!audio.current || audio.current.state === 'closed') audio.current = typeof AudioContext === 'undefined' ? null : new AudioContext();
    void audio.current?.resume();
    const timer = latest.current[step] ?? { left: full, end: null };
    const next: Timer = timer.end !== null ? { left: timer.left, end: null } : timer.left === 0 ? { left: full, end: null } : { left: timer.left, end: Date.now() + timer.left * 1000 };
    put({ ...latest.current, [step]: next });
  }, [put]);

  return { timers, toggle, clear: useCallback(() => put({}), [put]) };
}
