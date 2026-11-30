import { pitchClassToIndex } from './pitch';
import type { ChordMatchResult } from './types';

const CHROMA_BINS = 12;
const MIN_CHROMA_HZ = 50;
const MAX_CHROMA_HZ = 4200;
const MIN_CHROMA_FFT_SIZE = 16384;

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) {
    p <<= 1;
  }
  return p;
}

/**
 * In-place iterative radix-2 Cooley-Tukey FFT.
 */
function fftInPlace(real: Float64Array, imag: Float64Array): void {
  const n = real.length;

  let j = 0;
  for (let i = 0; i < n; i += 1) {
    if (i < j) {
      const tr = real[i];
      const ti = imag[i];
      real[i] = real[j];
      imag[i] = imag[j];
      real[j] = tr;
      imag[j] = ti;
    }
    let bit = n >> 1;
    while (bit > 0 && (j & bit) !== 0) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
  }

  for (let size = 2; size <= n; size <<= 1) {
    const halfSize = size >> 1;
    const angleStep = (-2 * Math.PI) / size;
    const wStepReal = Math.cos(angleStep);
    const wStepImag = Math.sin(angleStep);

    for (let start = 0; start < n; start += size) {
      let wReal = 1;
      let wImag = 0;
      for (let k = 0; k < halfSize; k += 1) {
        const evenIdx = start + k;
        const oddIdx = evenIdx + halfSize;
        const oddReal = real[oddIdx] * wReal - imag[oddIdx] * wImag;
        const oddImag = real[oddIdx] * wImag + imag[oddIdx] * wReal;

        real[oddIdx] = real[evenIdx] - oddReal;
        imag[oddIdx] = imag[evenIdx] - oddImag;
        real[evenIdx] += oddReal;
        imag[evenIdx] += oddImag;

        const nextWReal = wReal * wStepReal - wImag * wStepImag;
        wImag = wReal * wStepImag + wImag * wStepReal;
        wReal = nextWReal;
      }
    }
  }
}

function computeZeroPaddedMagnitudeSpectrum(buf: Float32Array, fftSize: number): Float64Array {
  const real = new Float64Array(fftSize);
  const imag = new Float64Array(fftSize);

  let mean = 0;
  for (let i = 0; i < buf.length; i += 1) {
    mean += buf[i];
  }
  mean /= buf.length;

  const denom = Math.max(1, buf.length - 1);
  for (let i = 0; i < buf.length; i += 1) {
    const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / denom));
    real[i] = (buf[i] - mean) * hann;
  }

  fftInPlace(real, imag);

  const halfBins = fftSize >> 1;
  const magnitudes = new Float64Array(halfBins);
  for (let k = 0; k < halfBins; k += 1) {
    magnitudes[k] = Math.hypot(real[k], imag[k]);
  }
  return magnitudes;
}

function interpolatePeakBin(magnitudes: Float64Array, bin: number): number {
  if (bin <= 0 || bin >= magnitudes.length - 1) {
    return bin;
  }
  const prev = magnitudes[bin - 1];
  const curr = magnitudes[bin];
  const next = magnitudes[bin + 1];
  const denom = 2 * (prev - 2 * curr + next);
  if (Math.abs(denom) < 1e-12) {
    return bin;
  }
  const delta = Math.max(-0.5, Math.min(0.5, (prev - next) / denom));
  return bin + delta;
}

/**
 * Computes a 12-element normalized chroma vector [C, C#, D, D#, E, F, F#, G, G#, A, A#, B]
 * using a zero-padded Hann-windowed FFT and spectral peak projection.
 */
export function computeChroma(buf: Float32Array, sampleRate: number): number[] {
  const chroma = new Array<number>(CHROMA_BINS).fill(0);
  if (buf.length < 32 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return chroma;
  }

  const fftSize = nextPowerOfTwo(Math.max(buf.length, MIN_CHROMA_FFT_SIZE));
  const magnitudes = computeZeroPaddedMagnitudeSpectrum(buf, fftSize);
  const binHz = sampleRate / fftSize;

  const minBin = Math.max(1, Math.floor(MIN_CHROMA_HZ / binHz));
  const maxBin = Math.min(magnitudes.length - 2, Math.ceil(MAX_CHROMA_HZ / binHz));

  let peakCount = 0;
  for (let k = minBin; k <= maxBin; k += 1) {
    const mag = magnitudes[k];
    if (mag > 0 && mag >= magnitudes[k - 1] && mag >= magnitudes[k + 1]) {
      const refinedBin = interpolatePeakBin(magnitudes, k);
      const freq = refinedBin * binHz;
      if (freq >= MIN_CHROMA_HZ && freq <= MAX_CHROMA_HZ) {
        const midiFloat = 69 + 12 * Math.log2(freq / 440);
        const pitchClass = ((Math.round(midiFloat) % 12) + 12) % 12;
        chroma[pitchClass] += mag;
        peakCount += 1;
      }
    }
  }

  if (peakCount === 0) {
    return chroma;
  }

  const maxVal = Math.max(...chroma);
  if (maxVal <= 1e-9) {
    return new Array<number>(CHROMA_BINS).fill(0);
  }

  return chroma.map((value) => value / maxVal);
}

/**
 * Matches a 12-bin chroma vector against expected pitch classes (supports sharp and flat names).
 */
export function matchChord(chroma: number[], expectedPitchClasses: string[]): ChordMatchResult {
  if (chroma.length !== CHROMA_BINS || expectedPitchClasses.length === 0) {
    return { matched: false, score: 0 };
  }

  const expectedIndices = new Set<number>();
  for (const label of expectedPitchClasses) {
    const idx = pitchClassToIndex(label);
    if (idx !== null) {
      expectedIndices.add(idx);
    }
  }

  if (expectedIndices.size === 0) {
    return { matched: false, score: 0 };
  }

  const maxEnergy = Math.max(...chroma);
  if (maxEnergy <= 0) {
    return { matched: false, score: 0 };
  }

  const normalized = chroma.map((v) => Math.max(0, v) / maxEnergy);

  let dotProduct = 0;
  let chromaNormSq = 0;
  let minExpected = 1;
  let maxUnexpected = 0;

  for (let i = 0; i < CHROMA_BINS; i += 1) {
    const val = normalized[i];
    chromaNormSq += val * val;
    if (expectedIndices.has(i)) {
      dotProduct += val;
      if (val < minExpected) {
        minExpected = val;
      }
    } else if (val > maxUnexpected) {
      maxUnexpected = val;
    }
  }

  if (chromaNormSq <= 0) {
    return { matched: false, score: 0 };
  }

  const score = dotProduct / Math.sqrt(expectedIndices.size * chromaNormSq);
  const clampedScore = Math.max(0, Math.min(1, score));
  const matched = clampedScore >= 0.78 && minExpected >= 0.25 && maxUnexpected < 0.65;

  return { matched, score: clampedScore };
}
