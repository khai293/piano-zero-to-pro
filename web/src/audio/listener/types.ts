export interface DetectedNote {
  pitch: string;
  midi: number;
  frequency: number;
  cents: number;
  clarity: number;
  timestamp: number;
}

export type ListenerState = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported';

export interface MicListenerOptions {
  minClarity?: number;
  minRms?: number;
  minNoteMs?: number;
}

export interface MicListener {
  readonly state: ListenerState;
  start(): Promise<void>;
  stop(): void;
  onNote(cb: (n: DetectedNote) => void): () => void;
  onLevel(cb: (rms: number) => void): () => void;
  onChroma(cb: (c: number[]) => void): () => void;
  setTuningOffsetCents(c: number): void;
}

export interface PitchDetectionResult {
  frequency: number;
  clarity: number;
}

export interface PitchConversionResult {
  pitch: string;
  midi: number;
  cents: number;
}

export interface ChordMatchResult {
  matched: boolean;
  score: number;
}

export interface SequenceProgress {
  index: number;
  done: boolean;
  correctCount: number;
  wrongCount: number;
  lastWrong?: string;
}

export type SequenceTolerance = 'strict' | 'pitch_class';

export interface SequenceMatcher {
  feed(n: DetectedNote): SequenceProgress;
  reset(): void;
}
