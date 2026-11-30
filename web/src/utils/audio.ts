export type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8';

export interface ParsedPitch {
  scientificPitch: string;
  noteLetter: 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
  accidental: '#' | 'b' | '';
  octave: number;
  midi: number;
  frequency: number;
}

export interface PianoKeySpec {
  scientificPitch: string;
  label: string;
  isBlack: boolean;
  midi: number;
  frequency: number;
  octave: number;
  shortcutKey?: string;
}

export type BeatCallback = (beatNumber: number, isAccent: boolean) => void;

const SEMITONE_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const CHROMATIC_SHARP_NAMES = [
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

const BLACK_KEY_CLASSES = new Set([1, 3, 6, 8, 10]);

const COMPUTER_KEYBOARD_SHORTCUTS: Record<string, string> = {
  C4: 'A',
  'C#4': 'W',
  D4: 'S',
  'D#4': 'E',
  E4: 'D',
  F4: 'F',
  'F#4': 'T',
  G4: 'G',
  'G#4': 'Y',
  A4: 'H',
  'A#4': 'U',
  B4: 'J',
  C5: 'K',
};

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {
      // Ignore autoplay resume errors in restricted environments
    });
  }
  return sharedAudioContext;
}

export function parseScientificPitch(input: string): ParsedPitch | null {
  const match = input.trim().match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!match) {
    return null;
  }
  const noteLetter = match[1].toUpperCase() as ParsedPitch['noteLetter'];
  const accidental = (match[2] ?? '') as ParsedPitch['accidental'];
  const octave = Number.parseInt(match[3], 10);

  const baseOffset = SEMITONE_OFFSETS[noteLetter];
  const accidentalShift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const midi = (octave + 1) * 12 + baseOffset + accidentalShift;
  const frequency = 440 * Math.pow(2, (midi - 69) / 12);

  return {
    scientificPitch: `${noteLetter}${accidental}${octave}`,
    noteLetter,
    accidental,
    octave,
    midi,
    frequency,
  };
}

export function getPitchFrequency(scientificPitch: string): number {
  const parsed = parseScientificPitch(scientificPitch);
  if (!parsed) {
    throw new Error(`Invalid scientific pitch: "${scientificPitch}"`);
  }
  return parsed.frequency;
}

export function midiToScientificPitch(midi: number): string {
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${CHROMATIC_SHARP_NAMES[pitchClass]}${octave}`;
}

export function buildKeyboardNotes(startPitch = 'C3', endPitch = 'C6'): PianoKeySpec[] {
  const start = parseScientificPitch(startPitch);
  const end = parseScientificPitch(endPitch);
  if (!start || !end || start.midi > end.midi) {
    return [];
  }

  const keys: PianoKeySpec[] = [];
  for (let midi = start.midi; midi <= end.midi; midi += 1) {
    const scientificPitch = midiToScientificPitch(midi);
    const pitchClass = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const isBlack = BLACK_KEY_CLASSES.has(pitchClass);
    const frequency = 440 * Math.pow(2, (midi - 69) / 12);
    keys.push({
      scientificPitch,
      label: scientificPitch,
      isBlack,
      midi,
      frequency,
      octave,
      shortcutKey: COMPUTER_KEYBOARD_SHORTCUTS[scientificPitch],
    });
  }
  return keys;
}

/**
 * Plays an acoustic-inspired piano tone using additive harmonics and an exponential decay envelope.
 */
export function playNote(scientificPitch: string, durationSec = 0.85, velocity = 0.72): void {
  const parsed = parseScientificPitch(scientificPitch);
  if (!parsed) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const safeDuration = Math.max(0.08, durationSec);
  const safeGain = Math.min(1, Math.max(0.05, velocity)) * 0.24;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(safeGain, now + 0.012);
  masterGain.gain.exponentialRampToValueAtTime(
    safeGain * 0.45,
    now + Math.min(0.18, safeDuration * 0.4),
  );
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + safeDuration);
  masterGain.connect(ctx.destination);

  // Fundamental + warm 2nd & subtle 3rd harmonic
  const harmonics: Array<{ ratio: number; level: number; type: OscillatorType }> = [
    { ratio: 1, level: 0.72, type: 'triangle' },
    { ratio: 2, level: 0.2, type: 'sine' },
    { ratio: 3, level: 0.08, type: 'sine' },
  ];

  for (const harmonic of harmonics) {
    const osc = ctx.createOscillator();
    const hGain = ctx.createGain();
    osc.type = harmonic.type;
    osc.frequency.setValueAtTime(parsed.frequency * harmonic.ratio, now);
    hGain.gain.setValueAtTime(harmonic.level, now);
    osc.connect(hGain);
    hGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + safeDuration + 0.02);
  }
}

export function getBeatsPerMeasure(timeSignature: TimeSignature): number {
  switch (timeSignature) {
    case '2/4':
      return 2;
    case '3/4':
      return 3;
    case '4/4':
      return 4;
    case '6/8':
      return 6;
  }
}

export function clampBpm(bpm: number): number {
  return Math.min(220, Math.max(40, Math.round(bpm)));
}

export class MetronomeEngine {
  private bpm = 76;
  private timeSignature: TimeSignature = '4/4';
  private running = false;
  private currentBeat = 0;
  private timerId: number | null = null;
  private listeners = new Set<BeatCallback>();

  public getBpm(): number {
    return this.bpm;
  }

  public setBpm(nextBpm: number): number {
    this.bpm = clampBpm(nextBpm);
    if (this.running) {
      this.restartTimer();
    }
    return this.bpm;
  }

  public getTimeSignature(): TimeSignature {
    return this.timeSignature;
  }

  public setTimeSignature(nextTimeSignature: TimeSignature): void {
    this.timeSignature = nextTimeSignature;
    this.currentBeat = 0;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public onBeat(callback: BeatCallback): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.currentBeat = 0;
    this.tick();
    this.restartTimer();
  }

  public stop(): void {
    this.running = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.listeners.clear();
  }

  private restartTimer(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
    }
    const intervalMs = Math.round((60 / this.bpm) * 1000);
    this.timerId = window.setInterval(() => {
      this.tick();
    }, intervalMs);
  }

  private tick(): void {
    const beatsPerMeasure = getBeatsPerMeasure(this.timeSignature);
    this.currentBeat = (this.currentBeat % beatsPerMeasure) + 1;
    const isAccent = this.currentBeat === 1;
    this.playClickSound(isAccent);
    for (const listener of this.listeners) {
      listener(this.currentBeat, isAccent);
    }
  }

  private playClickSound(isAccent: boolean): void {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 1240 : 880, now);
    gain.gain.setValueAtTime(isAccent ? 0.28 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export function createMetronome(): MetronomeEngine {
  return new MetronomeEngine();
}
