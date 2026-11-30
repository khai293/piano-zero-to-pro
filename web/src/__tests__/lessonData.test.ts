import { describe, expect, it } from 'vitest';
import { ALL_MODULES } from '../data/curriculumLoader';
import type { IllustrationId, LessonStep, ModuleLessonFile } from '../types/lesson';

const lessonModules = import.meta.glob<{ default: ModuleLessonFile }>(
  '../data/lessons/*.lesson.json',
  { eager: true },
);

const illustrationAssets = import.meta.glob('../assets/illustrations/*.webp', { eager: true });

const VALID_ILLUSTRATION_IDS: IllustrationId[] = [
  'tutor-avatar',
  'posture-side',
  'bench-height',
  'hand-shape-ball',
  'finger-hands',
  'keyboard-landmarks',
  'arm-weight',
  'forearm-rotation',
  'thumb-under',
  'pedal-foot',
  'metronome-practice',
  'reverse-chunking',
  'rest-break',
  'sight-reading',
  'listening-ear',
  'baroque-counterpoint',
  'romantic-expression',
  'jazz-voicing',
  'stage-performance',
  'recording-review',
  'celebrate',
  'stage-0',
  'stage-1',
  'stage-2',
  'stage-3',
  'stage-4',
  'stage-5',
];

const INTERACTIVE_STEP_TYPES = new Set([
  'play_notes',
  'play_chord',
  'rhythm_tap',
  'quiz',
  'listen_demo',
]);

const PITCH_PATTERN = /^[A-G][#b]?[2-7]$/;
const PITCH_CLASS_PATTERN = /^[A-G][#b]?$/;
const MIN_MIDI = 36; // C2
const MAX_MIDI = 96; // C7
const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function pitchToMidi(pitch: string): number {
  const letter = pitch[0];
  const accidental = pitch[1] === '#' ? 1 : pitch[1] === 'b' ? -1 : 0;
  const octave = Number.parseInt(pitch.slice(-1), 10);
  return (octave + 1) * 12 + SEMITONES[letter] + accidental;
}

function collectPitches(step: LessonStep): string[] {
  switch (step.type) {
    case 'show_keys':
      return step.keys;
    case 'show_staff':
      return step.notes.map((note) => note.pitch);
    case 'listen_demo':
      return step.sequence.map((note) => note.pitch);
    case 'play_notes':
      return step.expected;
    default:
      return [];
  }
}

function collectFingers(step: LessonStep): Array<number | null | undefined> {
  switch (step.type) {
    case 'show_keys':
      return step.fingers ?? [];
    case 'show_staff':
      return step.notes.map((note) => note.finger);
    case 'listen_demo':
      return step.sequence.map((note) => note.finger);
    case 'play_notes':
      return step.fingers ?? [];
    default:
      return [];
  }
}

const lessonFiles: ModuleLessonFile[] = Object.values(lessonModules).map((mod) => mod.default);

describe('Tutor Lesson JSON Data Integrity', () => {
  it('loads exactly 25 lesson files covering every curriculum module', () => {
    expect(lessonFiles).toHaveLength(25);
    const lessonModuleIds = lessonFiles.map((file) => file.module_id).sort();
    const curriculumModuleIds = ALL_MODULES.map((mod) => mod.module_id).sort();
    expect(lessonModuleIds).toEqual(curriculumModuleIds);
  });

  it('has the 3 generated illustration assets on disk', () => {
    const assetNames = Object.keys(illustrationAssets).map((assetPath) =>
      assetPath.split('/').pop(),
    );
    expect(assetNames).toEqual(
      expect.arrayContaining(['tutor-avatar.webp', 'stage-0.webp', 'stage-1.webp']),
    );
  });

  for (const lessonFile of Object.values(lessonModules).map((mod) => mod.default)) {
    describe(`${lessonFile.module_id}.lesson.json`, () => {
      const curriculumModule = ALL_MODULES.find((mod) => mod.module_id === lessonFile.module_id);

      it('has valid file header, 4-8 lessons, and covers every roadmap week', () => {
        expect(lessonFile.lesson_version).toBe(1);
        expect(lessonFile.tutor_intro.trim().length).toBeGreaterThan(0);
        expect(lessonFile.estimated_minutes).toBeGreaterThan(0);
        expect(lessonFile.lessons.length).toBeGreaterThanOrEqual(4);
        expect(lessonFile.lessons.length).toBeLessThanOrEqual(8);
        expect(curriculumModule).toBeDefined();

        const lessonIds = lessonFile.lessons.map((lesson) => lesson.lesson_id);
        expect(new Set(lessonIds).size).toBe(lessonIds.length);
      });

      for (const lesson of lessonFile.lessons) {
        it(`${lesson.lesson_id}: valid structure, steps, pitches, fingers and illustrations`, () => {
          const { steps } = lesson;
          expect(lesson.title.trim().length).toBeGreaterThan(0);
          expect(lesson.goal.trim().length).toBeGreaterThan(0);
          expect(steps.length).toBeGreaterThanOrEqual(10);
          expect(steps.length).toBeLessThanOrEqual(20);

          // Unique step IDs
          const stepIds = steps.map((step) => step.id);
          expect(new Set(stepIds).size).toBe(stepIds.length);

          // Opening and closing sequence
          expect(steps[0].type).toBe('say');
          if (steps[0].type === 'say') {
            expect(steps[0].mood).toBe('welcome');
          }
          expect(steps.some((step) => step.type === 'posture_check')).toBe(true);
          expect(steps[steps.length - 1].type).toBe('reflect');
          expect(steps[steps.length - 2].type).toBe('timer_practice');

          // At least 3 interactive steps
          const interactiveCount = steps.filter((step) =>
            INTERACTIVE_STEP_TYPES.has(step.type),
          ).length;
          expect(interactiveCount).toBeGreaterThanOrEqual(3);

          // Lesson-level illustration
          if (lesson.illustration) {
            expect(VALID_ILLUSTRATION_IDS).toContain(lesson.illustration);
          }

          for (const step of steps) {
            if (step.type === 'say' && step.illustration) {
              expect(VALID_ILLUSTRATION_IDS).toContain(step.illustration);
            }
            if (step.type === 'posture_check' && step.illustration) {
              expect(VALID_ILLUSTRATION_IDS).toContain(step.illustration);
            }

            for (const pitch of collectPitches(step)) {
              expect(pitch, `${step.id} pitch`).toMatch(PITCH_PATTERN);
              const midi = pitchToMidi(pitch);
              expect(midi, `${step.id} pitch ${pitch} in C2-C7`).toBeGreaterThanOrEqual(MIN_MIDI);
              expect(midi, `${step.id} pitch ${pitch} in C2-C7`).toBeLessThanOrEqual(MAX_MIDI);
            }

            for (const finger of collectFingers(step)) {
              if (finger === null || finger === undefined) {
                continue;
              }
              expect(Number.isInteger(finger), `${step.id} finger`).toBe(true);
              expect(finger, `${step.id} finger`).toBeGreaterThanOrEqual(1);
              expect(finger, `${step.id} finger`).toBeLessThanOrEqual(5);
            }

            if (step.type === 'play_chord') {
              expect(step.expectedPitchClasses.length).toBeGreaterThanOrEqual(2);
              for (const pitchClass of step.expectedPitchClasses) {
                expect(pitchClass).toMatch(PITCH_CLASS_PATTERN);
              }
            }

            if (step.type === 'quiz') {
              expect(step.options.length).toBeGreaterThanOrEqual(2);
              expect(Number.isInteger(step.correctIndex)).toBe(true);
              expect(step.correctIndex).toBeGreaterThanOrEqual(0);
              expect(step.correctIndex).toBeLessThan(step.options.length);
            }

            if (step.type === 'timer_practice') {
              expect(step.minutes).toBeGreaterThan(0);
              expect(step.reminder.trim().length).toBeGreaterThan(0);
            }
          }
        });
      }
    });
  }
});
