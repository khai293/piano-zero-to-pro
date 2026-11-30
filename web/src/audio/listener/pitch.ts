import type { PitchConversionResult, PitchDetectionResult } from './types';

export const CHROMATIC_SHARP_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

const NOTE_BASE_SEMITONES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const MIN_PIANO_HZ = 27;
const MAX_PIANO_HZ = 4500;
const YIN_THRESHOLD = 0.22;
const MIN_SIGNAL_RMS = 1e-5;

/**
 * Parses a scientific pitch string (e.g. "Bb3", "A#3", "C4") into a MIDI note number.
 */
export function parsePitchToMidi(input: string): number | null {
  const match = input.trim().match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!match) {
    return null;
  }
  const letter = match[1].toUpperCase();
  const accidental = match[2] ?? '';
  const octave = Number.parseInt(match[3], 10);
  const base = NOTE_BASE_SEMITONES[letter];
  if (base === undefined) {
    return null;
  }
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + base + shift;
}

/**
 * Normalizes a pitch class string (e.g. "Bb", "db", "A#3") into a 0..11 semitone index (C=0..B=11).
 */
export function pitchClassToIndex(input: string): number | null {
  const match = input.trim().match(/^([A-Ga-g])([#b]?)(?:-?\d)?$/);
  if (!match) {
    return null;
  }
  const letter = match[1].toUpperCase();
  const accidental = match[2] ?? '';
  const base = NOTE_BASE_SEMITONES[letter];
  if (base === undefined) {
    return null;
  }
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (((base + shift) % 12) + 12) % 12;
}

/**
 * Converts a frequency in Hz to scientific pitch (sharp notation), MIDI number, and cent deviation.
 * Positive `offsetCents` shifts a flat instrument upward toward concert pitch.
 */
export function frequencyToPitch(freq: number, offsetCents = 0): PitchConversionResult {
  if (!Number.isFinite(freq) || freq <= 0) {
    return { pitch: 'C-1', midi: 0, cents: 0 };
  }

  const safeOffset = Number.isFinite(offsetCents) ? offsetCents : 0;
  const semitonesFromA4 = 12 * Math.log2(freq / 440) + safeOffset / 100;
  const nearestSemitone = Math.round(semitonesFromA4);
  const midi = 69 + nearestSemitone;
  const rawCents = Math.round((semitonesFromA4 - nearestSemitone) * 100);
  const cents = rawCents === 0 ? 0 : rawCents;

  const pitchClassIndex = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const pitch = `${CHROMATIC_SHARP_NAMES[pitchClassIndex]}${octave}`;

  return { pitch, midi, cents };
}

function computeRms(buf: Float32Array): number {
  let sumSq = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const sample = buf[i];
    sumSq += sample * sample;
  }
  return Math.sqrt(sumSq / buf.length);
}

function computeCmndf(buf: Float32Array, windowSize: number, maxLag: number): Float32Array {
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau += 1) {
    let diffSum = 0;
    for (let j = 0; j < windowSize; j += 1) {
      const delta = buf[j] - buf[j + tau];
      diffSum += delta * delta;
    }
    runningSum += diffSum;
    cmndf[tau] = runningSum > 0 ? (diffSum * tau) / runningSum : 1;
  }
  return cmndf;
}

function descendToLocalMinimum(cmndf: Float32Array, startLag: number, maxLag: number): number {
  let tau = startLag;
  while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
    tau += 1;
  }
  return tau;
}

/**
 * Guards against octave-up errors when the 2nd or 3rd harmonic produces an early CMNDF dip
 * while the true fundamental period at 2x or 3x lag has a much deeper dip.
 */
function guardAgainstHarmonicError(
  cmndf: Float32Array,
  candidateTau: number,
  maxLag: number,
): number {
  let bestTau = candidateTau;
  const candidateVal = cmndf[candidateTau];

  for (const multiplier of [2, 3]) {
    const center = Math.round(candidateTau * multiplier);
    if (center >= maxLag) {
      continue;
    }
    const low = Math.max(candidateTau + 1, Math.floor(center * 0.94));
    const high = Math.min(maxLag, Math.ceil(center * 1.06));

    let subMinTau = low;
    let subMinVal = cmndf[low];
    for (let tau = low + 1; tau <= high; tau += 1) {
      if (cmndf[tau] < subMinVal) {
        subMinVal = cmndf[tau];
        subMinTau = tau;
      }
    }

    const isDeepFundamental =
      subMinVal < YIN_THRESHOLD &&
      subMinVal < candidateVal * 0.65 &&
      candidateVal - subMinVal > 0.015;

    if (isDeepFundamental && subMinVal < cmndf[bestTau]) {
      bestTau = subMinTau;
    }
  }

  return bestTau;
}

function refineLagParabolic(cmndf: Float32Array, tau: number, maxLag: number): number {
  if (tau <= 1 || tau >= maxLag) {
    return tau;
  }
  const prev = cmndf[tau - 1];
  const curr = cmndf[tau];
  const next = cmndf[tau + 1];
  const denom = 2 * (prev - 2 * curr + next);
  if (Math.abs(denom) < 1e-12) {
    return tau;
  }
  const shift = (prev - next) / denom;
  const clampedShift = Math.max(-0.5, Math.min(0.5, shift));
  return tau + clampedShift;
}

/**
 * Detects the fundamental pitch frequency and clarity [0..1] using the YIN algorithm
 * with parabolic lag interpolation and a sub-harmonic check to prevent octave-up errors.
 */
export function detectPitchYin(buf: Float32Array, sampleRate: number): PitchDetectionResult | null {
  if (buf.length < 32 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return null;
  }

  if (computeRms(buf) < MIN_SIGNAL_RMS) {
    return null;
  }

  const windowSize = Math.floor(buf.length / 2);
  const minLag = Math.max(2, Math.floor(sampleRate / MAX_PIANO_HZ));
  const maxLag = Math.min(windowSize - 1, Math.floor(sampleRate / MIN_PIANO_HZ));
  if (minLag >= maxLag) {
    return null;
  }

  const cmndf = computeCmndf(buf, windowSize, maxLag);

  let initialTau = -1;
  for (let tau = minLag; tau <= maxLag; tau += 1) {
    if (cmndf[tau] < YIN_THRESHOLD) {
      initialTau = descendToLocalMinimum(cmndf, tau, maxLag);
      break;
    }
  }

  if (initialTau === -1) {
    return null;
  }

  const guardedTau = guardAgainstHarmonicError(cmndf, initialTau, maxLag);
  const refinedTau = refineLagParabolic(cmndf, guardedTau, maxLag);
  const frequency = sampleRate / refinedTau;
  const clarity = Math.max(0, Math.min(1, 1 - cmndf[guardedTau]));

  if (!Number.isFinite(frequency) || frequency <= 0) {
    return null;
  }

  return { frequency, clarity };
}
