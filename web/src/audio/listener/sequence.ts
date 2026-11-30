import { parsePitchToMidi, pitchClassToIndex } from './pitch';
import type { DetectedNote, SequenceMatcher, SequenceProgress, SequenceTolerance } from './types';

function matchesTarget(
  detected: DetectedNote,
  expectedPitch: string,
  tolerance: SequenceTolerance,
): boolean {
  if (tolerance === 'strict') {
    const expectedMidi = parsePitchToMidi(expectedPitch);
    if (expectedMidi !== null) {
      return detected.midi === expectedMidi;
    }
    return detected.pitch.toUpperCase() === expectedPitch.trim().toUpperCase();
  }

  const expectedClass = pitchClassToIndex(expectedPitch);
  const detectedClass = ((detected.midi % 12) + 12) % 12;
  if (expectedClass !== null) {
    return detectedClass === expectedClass;
  }
  return false;
}

/**
 * Creates a stateful step-by-step sequence matcher supporting strict (octave + enharmonic)
 * and pitch-class (any octave) tolerances.
 */
export function createSequenceMatcher(
  expected: string[],
  tolerance: SequenceTolerance,
): SequenceMatcher {
  let index = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let lastWrong: string | undefined;

  const snapshot = (): SequenceProgress => ({
    index,
    done: index >= expected.length,
    correctCount,
    wrongCount,
    ...(lastWrong !== undefined ? { lastWrong } : {}),
  });

  return {
    feed(n: DetectedNote): SequenceProgress {
      if (index >= expected.length) {
        return snapshot();
      }

      if (matchesTarget(n, expected[index], tolerance)) {
        correctCount += 1;
        index += 1;
      } else {
        wrongCount += 1;
        lastWrong = n.pitch;
      }

      return snapshot();
    },

    reset(): void {
      index = 0;
      correctCount = 0;
      wrongCount = 0;
      lastWrong = undefined;
    },
  };
}
