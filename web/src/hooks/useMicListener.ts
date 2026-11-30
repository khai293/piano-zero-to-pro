import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createMicListener,
  type DetectedNote,
  type ListenerState,
  type MicListener,
  type MicListenerOptions,
} from '../audio/listener';

const ZERO_CHROMA: number[] = new Array<number>(12).fill(0);
const UI_UPDATE_INTERVAL_MS = 45;

export interface UseMicListenerResult {
  state: ListenerState;
  level: number;
  lastNote: DetectedNote | null;
  chroma: number[];
  start: () => Promise<void>;
  stop: () => void;
  subscribeNote: (cb: (n: DetectedNote) => void) => () => void;
  setTuningOffsetCents: (cents: number) => void;
}

/**
 * React hook managing a MicListener lifecycle, live RMS level, chroma vector,
 * last detected note, and imperative note subscription. Automatically stops on unmount.
 */
export function useMicListener(opts?: MicListenerOptions): UseMicListenerResult {
  const listenerRef = useRef<MicListener | null>(null);
  const initialOptsRef = useRef<MicListenerOptions | undefined>(opts);
  if (!listenerRef.current) {
    listenerRef.current = createMicListener(initialOptsRef.current);
  }

  const [state, setState] = useState<ListenerState>(listenerRef.current.state);
  const [level, setLevel] = useState<number>(0);
  const [lastNote, setLastNote] = useState<DetectedNote | null>(null);
  const [chroma, setChroma] = useState<number[]>(ZERO_CHROMA);

  const lastLevelUpdateRef = useRef<number>(0);
  const lastChromaUpdateRef = useRef<number>(0);

  useEffect(() => {
    const listener = listenerRef.current;
    if (!listener) {
      return;
    }

    const unsubNote = listener.onNote((note) => {
      setLastNote(note);
    });

    const unsubLevel = listener.onLevel((rms) => {
      const now = performance.now();
      if (now - lastLevelUpdateRef.current >= UI_UPDATE_INTERVAL_MS) {
        lastLevelUpdateRef.current = now;
        setLevel(rms);
      }
    });

    const unsubChroma = listener.onChroma((nextChroma) => {
      const now = performance.now();
      if (now - lastChromaUpdateRef.current >= UI_UPDATE_INTERVAL_MS) {
        lastChromaUpdateRef.current = now;
        setChroma(nextChroma);
      }
    });

    return () => {
      unsubNote();
      unsubLevel();
      unsubChroma();
      listener.stop();
    };
  }, []);

  const start = useCallback(async (): Promise<void> => {
    const listener = listenerRef.current;
    if (!listener) {
      return;
    }
    const startPromise = listener.start();
    setState(listener.state);
    await startPromise;
    setState(listener.state);
  }, []);

  const stop = useCallback((): void => {
    const listener = listenerRef.current;
    if (!listener) {
      return;
    }
    listener.stop();
    setState(listener.state);
    setLevel(0);
    setChroma(ZERO_CHROMA);
  }, []);

  const subscribeNote = useCallback((cb: (n: DetectedNote) => void): (() => void) => {
    const listener = listenerRef.current;
    if (!listener) {
      return () => {};
    }
    return listener.onNote(cb);
  }, []);

  const setTuningOffsetCents = useCallback((cents: number): void => {
    listenerRef.current?.setTuningOffsetCents(cents);
  }, []);

  return {
    state,
    level,
    lastNote,
    chroma,
    start,
    stop,
    subscribeNote,
    setTuningOffsetCents,
  };
}
