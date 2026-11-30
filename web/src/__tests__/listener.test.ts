import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeChroma,
  createMicListener,
  createSequenceMatcher,
  detectPitchYin,
  frequencyToPitch,
  matchChord,
  type DetectedNote,
} from '../audio/listener';
import { useMicListener } from '../hooks/useMicListener';

const SAMPLE_RATE = 44100;

function synthPianoTone(
  frequency: number,
  length = 4096,
  sampleRate = SAMPLE_RATE,
  harmonicAmps: number[] = [1.0, 0.55, 0.28, 0.14],
  decayRate = 3.5,
): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.exp(-decayRate * t);
    let sample = 0;
    for (let h = 0; h < harmonicAmps.length; h += 1) {
      sample += harmonicAmps[h] * Math.sin(2 * Math.PI * frequency * (h + 1) * t);
    }
    buf[i] = sample * envelope * 0.5;
  }
  return buf;
}

function synthChord(frequencies: number[], length = 4096, sampleRate = SAMPLE_RATE): Float32Array {
  const buf = new Float32Array(length);
  for (const freq of frequencies) {
    const noteBuf = synthPianoTone(freq, length, sampleRate);
    for (let i = 0; i < length; i += 1) {
      buf[i] += noteBuf[i] / frequencies.length;
    }
  }
  return buf;
}

function makeNote(pitch: string, midi: number, frequency = 440): DetectedNote {
  return {
    pitch,
    midi,
    frequency,
    cents: 0,
    clarity: 0.98,
    timestamp: 1000,
  };
}

describe('detectPitchYin & frequencyToPitch', () => {
  it('detects C3, A4, and C6 from synthetic decaying harmonic tones at 44100 Hz', () => {
    const targets = [
      { expectedPitch: 'C3', expectedMidi: 48, freq: 130.81278 },
      { expectedPitch: 'A4', expectedMidi: 69, freq: 440.0 },
      { expectedPitch: 'C6', expectedMidi: 84, freq: 1046.50226 },
    ];

    for (const target of targets) {
      const buf = synthPianoTone(target.freq);
      const detected = detectPitchYin(buf, SAMPLE_RATE);
      expect(detected).not.toBeNull();
      expect(detected!.clarity).toBeGreaterThan(0.85);

      const converted = frequencyToPitch(detected!.frequency);
      expect(converted.pitch).toBe(target.expectedPitch);
      expect(converted.midi).toBe(target.expectedMidi);
      expect(Math.abs(converted.cents)).toBeLessThanOrEqual(5);
    }
  });

  it('guards against 2x harmonic octave-up errors when 2nd harmonic is stronger than fundamental', () => {
    // Low C3 where 2nd harmonic (C4) has higher amplitude than fundamental
    const buf = synthPianoTone(130.81278, 4096, SAMPLE_RATE, [0.45, 0.95, 0.35, 0.15]);
    const detected = detectPitchYin(buf, SAMPLE_RATE);
    expect(detected).not.toBeNull();
    const converted = frequencyToPitch(detected!.frequency);
    expect(converted.pitch).toBe('C3');
  });

  it('returns null for silence and non-periodic white noise', () => {
    const silence = new Float32Array(4096);
    expect(detectPitchYin(silence, SAMPLE_RATE)).toBeNull();

    // Deterministic pseudo-random noise (LCG)
    const noise = new Float32Array(4096);
    let seed = 123456789;
    for (let i = 0; i < noise.length; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      noise[i] = (seed / 0xffffffff) * 2 - 1;
    }
    expect(detectPitchYin(noise, SAMPLE_RATE)).toBeNull();
  });

  it('supports tuning calibration offsetCents and sharp accidental notation', () => {
    const flatA4Hz = 440 * Math.pow(2, -25 / 1200);
    const uncalibrated = frequencyToPitch(flatA4Hz, 0);
    expect(uncalibrated).toEqual({ pitch: 'A4', midi: 69, cents: -25 });

    const calibrated = frequencyToPitch(flatA4Hz, 25);
    expect(calibrated).toEqual({ pitch: 'A4', midi: 69, cents: 0 });

    const cSharp4Hz = 440 * Math.pow(2, (61 - 69) / 12);
    expect(frequencyToPitch(cSharp4Hz)).toEqual({ pitch: 'C#4', midi: 61, cents: 0 });
  });
});

describe('computeChroma & matchChord', () => {
  it('matches a synthetic C-E-G major triad and rejects C-Eb-G', () => {
    const cMajorBuf = synthChord([261.6256, 329.6276, 391.9954], 4096, SAMPLE_RATE);
    const chroma = computeChroma(cMajorBuf, SAMPLE_RATE);

    expect(chroma).toHaveLength(12);
    expect(chroma[0]).toBeGreaterThan(0.5); // C
    expect(chroma[4]).toBeGreaterThan(0.5); // E
    expect(chroma[7]).toBeGreaterThan(0.5); // G
    expect(chroma[3]).toBeLessThan(0.15); // Eb

    const majorResult = matchChord(chroma, ['C', 'E', 'G']);
    expect(majorResult.matched).toBe(true);
    expect(majorResult.score).toBeGreaterThan(0.8);

    const minorResult = matchChord(chroma, ['C', 'Eb', 'G']);
    expect(minorResult.matched).toBe(false);
  });

  it('normalizes sharp and flat pitch class names enharmonically', () => {
    const cMinorBuf = synthChord([261.6256, 311.127, 391.9954], 4096, SAMPLE_RATE);
    const chroma = computeChroma(cMinorBuf, SAMPLE_RATE);

    expect(matchChord(chroma, ['C', 'Eb', 'G']).matched).toBe(true);
    expect(matchChord(chroma, ['C', 'D#', 'G']).matched).toBe(true);
    expect(matchChord(chroma, ['C', 'E', 'G']).matched).toBe(false);
  });

  it('returns zero chroma and matched: false for silent buffers', () => {
    const silence = new Float32Array(4096);
    const chroma = computeChroma(silence, SAMPLE_RATE);
    expect(chroma).toEqual(new Array(12).fill(0));
    expect(matchChord(chroma, ['C', 'E', 'G'])).toEqual({ matched: false, score: 0 });
  });
});

describe('createSequenceMatcher', () => {
  it('enforces exact octave and enharmonic equivalence in strict mode', () => {
    const matcher = createSequenceMatcher(['C4', 'Bb3', 'E4'], 'strict');

    // Wrong octave -> wrong
    const p1 = matcher.feed(makeNote('C5', 72, 523.25));
    expect(p1).toEqual({
      index: 0,
      done: false,
      correctCount: 0,
      wrongCount: 1,
      lastWrong: 'C5',
    });

    // Exact C4 -> advance
    const p2 = matcher.feed(makeNote('C4', 60, 261.63));
    expect(p2.index).toBe(1);
    expect(p2.correctCount).toBe(1);

    // Enharmonic A#3 matches Bb3 in strict mode
    const p3 = matcher.feed(makeNote('A#3', 58, 233.08));
    expect(p3.index).toBe(2);
    expect(p3.correctCount).toBe(2);

    // Final note E4 -> done
    const p4 = matcher.feed(makeNote('E4', 64, 329.63));
    expect(p4).toEqual({
      index: 3,
      done: true,
      correctCount: 3,
      wrongCount: 1,
      lastWrong: 'C5',
    });

    // Reset clears progress
    matcher.reset();
    const p5 = matcher.feed(makeNote('C4', 60, 261.63));
    expect(p5).toEqual({
      index: 1,
      done: false,
      correctCount: 1,
      wrongCount: 0,
    });
  });

  it('matches any octave and enharmonics in pitch_class mode', () => {
    const matcher = createSequenceMatcher(['C4', 'Bb3', 'G4'], 'pitch_class');

    expect(matcher.feed(makeNote('C2', 36, 65.41)).index).toBe(1);
    expect(matcher.feed(makeNote('A#5', 82, 932.33)).index).toBe(2);
    const doneProgress = matcher.feed(makeNote('G3', 55, 196.0));
    expect(doneProgress.done).toBe(true);
    expect(doneProgress.correctCount).toBe(3);
    expect(doneProgress.wrongCount).toBe(0);
  });
});

describe('createMicListener & useMicListener', () => {
  const originalNavigator = globalThis.navigator;
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
    });
  });

  it('reports unsupported when mediaDevices.getUserMedia is unavailable', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {},
      configurable: true,
    });

    const listener = createMicListener();
    expect(listener.state).toBe('idle');
    await listener.start();
    expect(listener.state).toBe('unsupported');
  });

  it('reports denied when getUserMedia rejects with NotAllowedError', async () => {
    const err = new Error('Permission denied');
    err.name = 'NotAllowedError';

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        mediaDevices: {
          getUserMedia: vi.fn().mockRejectedValue(err),
        },
      },
      configurable: true,
    });
    Object.defineProperty(window, 'AudioContext', {
      value: vi.fn(),
      configurable: true,
    });

    const listener = createMicListener();
    await listener.start();
    expect(listener.state).toBe('denied');
  });

  it('debounces a held piano key into one note event and gates silence', async () => {
    vi.useFakeTimers();

    const a4Tone = synthPianoTone(440, 4096, SAMPLE_RATE, [1, 0.5, 0.25, 0.1], 0.1);
    const silence = new Float32Array(4096);
    let currentFrame = a4Tone;

    const trackStop = vi.fn();
    const analyserMock = {
      fftSize: 2048,
      smoothingTimeConstant: 0.8,
      disconnect: vi.fn(),
      getFloatTimeDomainData: vi.fn((target: Float32Array) => {
        target.set(currentFrame);
      }),
    };

    const AudioContextMock = vi.fn().mockImplementation(() => ({
      sampleRate: SAMPLE_RATE,
      state: 'running',
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      createMediaStreamSource: vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() })),
      createAnalyser: vi.fn(() => analyserMock),
    }));

    const getUserMediaMock = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: trackStop }],
    });

    Object.defineProperty(globalThis, 'navigator', {
      value: { mediaDevices: { getUserMedia: getUserMediaMock } },
      configurable: true,
    });
    Object.defineProperty(window, 'AudioContext', {
      value: AudioContextMock,
      configurable: true,
    });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16),
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));

    const listener = createMicListener({ minClarity: 0.85, minRms: 0.015, minNoteMs: 100 });
    const notes: DetectedNote[] = [];
    listener.onNote((n) => notes.push(n));

    await listener.start();
    expect(listener.state).toBe('listening');
    expect(analyserMock.fftSize).toBe(4096);
    expect(getUserMediaMock).toHaveBeenCalledWith({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    // Hold A4 for ~200ms -> should fire only ONE note event
    await vi.advanceTimersByTimeAsync(200);
    expect(notes).toHaveLength(1);
    expect(notes[0].pitch).toBe('A4');

    // Release key -> silence for 100ms
    currentFrame = silence;
    await vi.advanceTimersByTimeAsync(100);
    expect(notes).toHaveLength(1);

    // Strike A4 again -> fires second note event
    currentFrame = a4Tone;
    await vi.advanceTimersByTimeAsync(150);
    expect(notes).toHaveLength(2);

    listener.stop();
    expect(listener.state).toBe('idle');
    expect(trackStop).toHaveBeenCalledTimes(1);
  });

  it('exposes expected API from useMicListener and stops mic on unmount', async () => {
    const trackStop = vi.fn();
    const closeMock = vi.fn().mockResolvedValue(undefined);
    const analyserMock = {
      fftSize: 2048,
      smoothingTimeConstant: 0.8,
      disconnect: vi.fn(),
      getFloatTimeDomainData: vi.fn((target: Float32Array) => target.fill(0)),
    };

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        mediaDevices: {
          getUserMedia: vi.fn().mockResolvedValue({
            getTracks: () => [{ stop: trackStop }],
          }),
        },
      },
      configurable: true,
    });
    Object.defineProperty(window, 'AudioContext', {
      value: vi.fn().mockImplementation(() => ({
        sampleRate: SAMPLE_RATE,
        state: 'running',
        resume: vi.fn().mockResolvedValue(undefined),
        close: closeMock,
        createMediaStreamSource: vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() })),
        createAnalyser: vi.fn(() => analyserMock),
      })),
      configurable: true,
    });

    const { result, unmount } = renderHook(() => useMicListener());
    expect(result.current.state).toBe('idle');
    expect(result.current.level).toBe(0);
    expect(result.current.lastNote).toBeNull();
    expect(result.current.chroma).toHaveLength(12);

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.state).toBe('listening');

    act(() => {
      result.current.setTuningOffsetCents(12);
    });

    unmount();
    expect(trackStop).toHaveBeenCalledTimes(1);
    expect(closeMock).toHaveBeenCalledTimes(1);
  });
});
