import type { ModuleId } from './curriculum';

export type TutorMood = 'welcome' | 'explain' | 'demo' | 'encourage' | 'celebrate' | 'caution';

export type IllustrationId =
  | 'tutor-avatar'
  | 'posture-side'
  | 'bench-height'
  | 'hand-shape-ball'
  | 'finger-hands'
  | 'keyboard-landmarks'
  | 'arm-weight'
  | 'forearm-rotation'
  | 'thumb-under'
  | 'pedal-foot'
  | 'metronome-practice'
  | 'reverse-chunking'
  | 'rest-break'
  | 'sight-reading'
  | 'listening-ear'
  | 'baroque-counterpoint'
  | 'romantic-expression'
  | 'jazz-voicing'
  | 'stage-performance'
  | 'recording-review'
  | 'celebrate'
  | 'stage-0'
  | 'stage-1'
  | 'stage-2'
  | 'stage-3'
  | 'stage-4'
  | 'stage-5';

export type Hand = 'L' | 'R' | 'both';

export interface NoteEvent {
  pitch: string;
  beats: number;
  finger?: number;
  hand?: 'L' | 'R';
}

export interface StaffNote {
  pitch: string;
  duration: 'w' | 'hd' | 'h' | 'q' | 'e';
  finger?: number;
}

interface StepBase {
  id: string;
}

export type LessonStep =
  | (StepBase & {
      type: 'say';
      mood: TutorMood;
      text: string;
      illustration?: IllustrationId;
    })
  | (StepBase & {
      type: 'show_keys';
      text: string;
      keys: string[];
      fingers?: (number | null)[];
      hand: Hand;
      playDemo?: boolean;
    })
  | (StepBase & {
      type: 'show_staff';
      text: string;
      clef: 'treble' | 'bass' | 'grand';
      notes: StaffNote[];
      timeSignature?: string;
    })
  | (StepBase & {
      type: 'listen_demo';
      text: string;
      sequence: NoteEvent[];
      bpm: number;
    })
  | (StepBase & {
      type: 'play_notes';
      text: string;
      expected: string[];
      hand: Hand;
      fingers?: number[];
      bpm?: number;
      tolerance: 'strict' | 'pitch_class';
      hintOnFail: string;
      praise: string;
    })
  | (StepBase & {
      type: 'play_chord';
      text: string;
      expectedPitchClasses: string[];
      hintOnFail: string;
      praise: string;
    })
  | (StepBase & {
      type: 'rhythm_tap';
      text: string;
      pattern: number[];
      bpm: number;
      timeSignature: string;
    })
  | (StepBase & {
      type: 'posture_check';
      text: string;
      checks: string[];
      illustration?: IllustrationId;
    })
  | (StepBase & {
      type: 'quiz';
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    })
  | (StepBase & {
      type: 'timer_practice';
      text: string;
      minutes: number;
      bpmStart?: number;
      bpmTarget?: number;
      reminder: string;
    })
  | (StepBase & {
      type: 'reflect';
      prompt: string;
    });

export interface TutorLesson {
  lesson_id: string;
  week: number;
  title: string;
  goal: string;
  illustration?: IllustrationId;
  steps: LessonStep[];
}

export interface ModuleLessonFile {
  module_id: ModuleId;
  lesson_version: 1;
  tutor_intro: string;
  estimated_minutes: number;
  lessons: TutorLesson[];
}
