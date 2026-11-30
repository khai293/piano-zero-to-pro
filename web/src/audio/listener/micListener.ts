import { computeChroma } from './chroma';
import { detectPitchYin, frequencyToPitch } from './pitch';
import type { DetectedNote, ListenerState, MicListener, MicListenerOptions } from './types';

const DEFAULT_MIN_CLARITY = 0.85;
const DEFAULT_MIN_RMS = 0.015;
const DEFAULT_MIN_NOTE_MS = 120;
const ANALYSER_FFT_SIZE = 4096;
const RELEASE_SILENCE_MS = 60;
const STABILITY_WINDOW_CAP_MS = 35;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function classifyMediaError(err: unknown): ListenerState {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name: unknown }).name);
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'denied';
    }
    if (name === 'NotSupportedError' || name === 'NotFoundError') {
      return 'unsupported';
    }
  }
  return 'denied';
}

function computeRms(buf: Float32Array): number {
  let sumSq = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const v = buf[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / buf.length);
}

/**
 * Creates a microphone listener backed by Web Audio AnalyserNode, YIN pitch detection,
 * RMS noise gating, and onset/debounce tracking so held piano keys emit a single note event.
 */
export function createMicListener(opts: MicListenerOptions = {}): MicListener {
  const minClarity = opts.minClarity ?? DEFAULT_MIN_CLARITY;
  const minRms = opts.minRms ?? DEFAULT_MIN_RMS;
  const minNoteMs = opts.minNoteMs ?? DEFAULT_MIN_NOTE_MS;

  let currentState: ListenerState = 'idle';
  let tuningOffsetCents = 0;

  let audioCtx: AudioContext | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let analyserNode: AnalyserNode | null = null;
  let mediaStream: MediaStream | null = null;
  let timeBuffer: Float32Array<ArrayBuffer> | null = null;
  let rafId: number | null = null;
  let timerId: number | null = null;

  // Onset & debounce tracking
  let lastEmittedMidi: number | null = null;
  let lastEmittedTime = 0;
  let candidateMidi: number | null = null;
  let candidateStartTime = 0;
  let silenceSince: number | null = null;
  let prevRms = 0;

  const noteListeners = new Set<(n: DetectedNote) => void>();
  const levelListeners = new Set<(rms: number) => void>();
  const chromaListeners = new Set<(c: number[]) => void>();

  const resetTracking = (): void => {
    lastEmittedMidi = null;
    lastEmittedTime = 0;
    candidateMidi = null;
    candidateStartTime = 0;
    silenceSince = null;
    prevRms = 0;
  };

  const cleanupAudioGraph = (): void => {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (sourceNode) {
      sourceNode.disconnect();
      sourceNode = null;
    }
    if (analyserNode) {
      analyserNode.disconnect();
      analyserNode = null;
    }
    if (mediaStream) {
      for (const track of mediaStream.getTracks()) {
        track.stop();
      }
      mediaStream = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => {
        // Ignore close errors if context was already closed
      });
      audioCtx = null;
    }
    timeBuffer = null;
    resetTracking();
  };

  const scheduleNextFrame = (tick: () => void): void => {
    if (currentState !== 'listening') {
      return;
    }
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    } else {
      timerId = setTimeout(tick, 16) as unknown as number;
    }
  };

  const processFrame = (): void => {
    if (currentState !== 'listening' || !analyserNode || !audioCtx || !timeBuffer) {
      return;
    }

    analyserNode.getFloatTimeDomainData(timeBuffer);
    const now = performance.now();
    const rms = computeRms(timeBuffer);

    for (const cb of levelListeners) {
      cb(rms);
    }

    if (chromaListeners.size > 0) {
      const chroma =
        rms >= minRms
          ? computeChroma(timeBuffer, audioCtx.sampleRate)
          : new Array<number>(12).fill(0);
      for (const cb of chromaListeners) {
        cb(chroma);
      }
    }

    if (rms < minRms) {
      candidateMidi = null;
      if (silenceSince === null) {
        silenceSince = now;
      } else if (now - silenceSince >= RELEASE_SILENCE_MS) {
        lastEmittedMidi = null;
      }
      prevRms = rms;
      scheduleNextFrame(processFrame);
      return;
    }

    silenceSince = null;
    const detected = detectPitchYin(timeBuffer, audioCtx.sampleRate);

    if (detected && detected.clarity >= minClarity) {
      const { pitch, midi, cents } = frequencyToPitch(detected.frequency, tuningOffsetCents);

      // Re-strike detection: sharp amplitude attack on an already-held pitch
      const isReOnset =
        lastEmittedMidi === midi &&
        now - lastEmittedTime >= minNoteMs &&
        rms > prevRms * 1.85 &&
        rms > minRms * 1.5;

      if (isReOnset) {
        lastEmittedMidi = null;
      }

      if (candidateMidi !== midi) {
        candidateMidi = midi;
        candidateStartTime = now;
      } else {
        const stabilityMs = Math.min(STABILITY_WINDOW_CAP_MS, minNoteMs);
        const isStable = now - candidateStartTime >= stabilityMs;
        const passedDebounce = lastEmittedTime === 0 || now - lastEmittedTime >= minNoteMs;
        const isNewNote = lastEmittedMidi !== midi;

        if (isStable && passedDebounce && isNewNote) {
          lastEmittedMidi = midi;
          lastEmittedTime = now;
          const event: DetectedNote = {
            pitch,
            midi,
            frequency: detected.frequency,
            cents,
            clarity: detected.clarity,
            timestamp: now,
          };
          for (const cb of noteListeners) {
            cb(event);
          }
        }
      }
    } else {
      candidateMidi = null;
    }

    prevRms = rms;
    scheduleNextFrame(processFrame);
  };

  return {
    get state(): ListenerState {
      return currentState;
    },

    async start(): Promise<void> {
      if (currentState === 'listening' || currentState === 'requesting') {
        return;
      }
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        currentState = 'unsupported';
        return;
      }
      const AudioCtx = getAudioContextConstructor();
      if (!AudioCtx) {
        currentState = 'unsupported';
        return;
      }

      currentState = 'requesting';

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });

        // Handle stop() called while awaiting permission prompt
        if (currentState !== 'requesting') {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }

        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = ANALYSER_FFT_SIZE;
        analyser.smoothingTimeConstant = 0;
        source.connect(analyser);

        mediaStream = stream;
        audioCtx = ctx;
        sourceNode = source;
        analyserNode = analyser;
        timeBuffer = new Float32Array(
          new ArrayBuffer(analyser.fftSize * Float32Array.BYTES_PER_ELEMENT),
        );
        resetTracking();

        currentState = 'listening';
        scheduleNextFrame(processFrame);
      } catch (err) {
        cleanupAudioGraph();
        currentState = classifyMediaError(err);
      }
    },

    stop(): void {
      cleanupAudioGraph();
      if (currentState === 'listening' || currentState === 'requesting') {
        currentState = 'idle';
      }
    },

    onNote(cb: (n: DetectedNote) => void): () => void {
      noteListeners.add(cb);
      return () => {
        noteListeners.delete(cb);
      };
    },

    onLevel(cb: (rms: number) => void): () => void {
      levelListeners.add(cb);
      return () => {
        levelListeners.delete(cb);
      };
    },

    onChroma(cb: (c: number[]) => void): () => void {
      chromaListeners.add(cb);
      return () => {
        chromaListeners.delete(cb);
      };
    },

    setTuningOffsetCents(c: number): void {
      if (Number.isFinite(c)) {
        tuningOffsetCents = c;
      }
    },
  };
}
