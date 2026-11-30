import M01_LESSONS from './lessons/M01.lesson.json';
import M02_LESSONS from './lessons/M02.lesson.json';
import M03_LESSONS from './lessons/M03.lesson.json';
import M04_LESSONS from './lessons/M04.lesson.json';
import M05_LESSONS from './lessons/M05.lesson.json';
import M06_LESSONS from './lessons/M06.lesson.json';
import M07_LESSONS from './lessons/M07.lesson.json';
import M08_LESSONS from './lessons/M08.lesson.json';
import M09_LESSONS from './lessons/M09.lesson.json';
import M10_LESSONS from './lessons/M10.lesson.json';
import M11_LESSONS from './lessons/M11.lesson.json';
import M12_LESSONS from './lessons/M12.lesson.json';
import M13_LESSONS from './lessons/M13.lesson.json';
import M14A_LESSONS from './lessons/M14A.lesson.json';
import M14B_LESSONS from './lessons/M14B.lesson.json';
import M15_LESSONS from './lessons/M15.lesson.json';
import M16_LESSONS from './lessons/M16.lesson.json';
import M17_LESSONS from './lessons/M17.lesson.json';
import M18_LESSONS from './lessons/M18.lesson.json';
import M19_LESSONS from './lessons/M19.lesson.json';
import M20_LESSONS from './lessons/M20.lesson.json';
import M21_LESSONS from './lessons/M21.lesson.json';
import M22_LESSONS from './lessons/M22.lesson.json';
import M23_LESSONS from './lessons/M23.lesson.json';
import M24_LESSONS from './lessons/M24.lesson.json';

import type { ModuleId } from '../types/curriculum';
import type { ModuleLessonFile, TutorLesson } from '../types/lesson';

export const ALL_MODULE_LESSONS: ModuleLessonFile[] = [
  M01_LESSONS,
  M02_LESSONS,
  M03_LESSONS,
  M04_LESSONS,
  M05_LESSONS,
  M06_LESSONS,
  M07_LESSONS,
  M08_LESSONS,
  M09_LESSONS,
  M10_LESSONS,
  M11_LESSONS,
  M12_LESSONS,
  M13_LESSONS,
  M14A_LESSONS,
  M14B_LESSONS,
  M15_LESSONS,
  M16_LESSONS,
  M17_LESSONS,
  M18_LESSONS,
  M19_LESSONS,
  M20_LESSONS,
  M21_LESSONS,
  M22_LESSONS,
  M23_LESSONS,
  M24_LESSONS,
] as ModuleLessonFile[];

export const LESSON_FILES_BY_MODULE: Record<ModuleId, ModuleLessonFile> = ALL_MODULE_LESSONS.reduce(
  (acc, lessonFile) => {
    acc[lessonFile.module_id] = lessonFile;
    return acc;
  },
  {} as Record<ModuleId, ModuleLessonFile>,
);

export function getLessonsForModule(moduleId: ModuleId): ModuleLessonFile | undefined {
  return LESSON_FILES_BY_MODULE[moduleId];
}

export function getLessonById(moduleId: ModuleId, lessonId: string): TutorLesson | undefined {
  const file = LESSON_FILES_BY_MODULE[moduleId];
  return file?.lessons.find((lesson) => lesson.lesson_id === lessonId);
}
