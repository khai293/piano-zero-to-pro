import { CheckCircle2, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { useAppStore } from '../../state/useAppStore';
import type { ModuleId } from '../../types/curriculum';
import type { ModuleLessonFile } from '../../types/lesson';

export interface ModuleLessonListProps {
  moduleId: ModuleId;
  lessonFile?: ModuleLessonFile;
  onOpenLesson?: (moduleId: ModuleId, lessonId: string) => void;
}

export function ModuleLessonList({ moduleId, lessonFile, onOpenLesson }: ModuleLessonListProps) {
  const { lessonProgress, openLesson } = useAppStore();
  const handleOpen = onOpenLesson ?? openLesson;

  if (!lessonFile || lessonFile.lessons.length === 0) {
    return (
      <div
        className="rounded-2xl border p-6 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <p className="text-base font-semibold text-theme-primary">
          Bài học gia sư 1:1 cho mô-đun {moduleId} đang được cập nhật
        </p>
        <p className="mt-1 text-sm text-theme-secondary">
          Bạn vẫn có thể xem Tổng quan, Lịch tập, Tác phẩm và Lý thuyết ở các tab bên cạnh.
        </p>
      </div>
    );
  }

  const completedCount = lessonFile.lessons.filter(
    (lesson) => lessonProgress[lesson.lesson_id]?.completed,
  ).length;

  return (
    <div className="space-y-5">
      <div
        className="rounded-2xl border p-5"
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Lộ trình gia sư 1:1</span>
            </div>
            <p className="text-sm leading-relaxed text-theme-primary sm:text-base">
              {lessonFile.tutor_intro}
            </p>
          </div>
          <div
            className="rounded-xl border px-3.5 py-2 text-right"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs text-theme-muted">Tiến độ bài học</p>
            <p className="text-lg font-bold tabular-nums text-theme-primary">
              {completedCount}/{lessonFile.lessons.length} bài
            </p>
            <p className="text-xs text-theme-secondary">~{lessonFile.estimated_minutes} phút</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {lessonFile.lessons.map((lesson, idx) => {
          const progress = lessonProgress[lesson.lesson_id];
          const doneSteps = progress?.completedStepIds.length ?? 0;
          const totalSteps = lesson.steps.length;
          const percent =
            totalSteps > 0 ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : 0;
          const isCompleted = Boolean(progress?.completed);
          const stars = progress?.stars ?? 0;
          const hasStarted = doneSteps > 0 && !isCompleted;

          return (
            <article
              key={lesson.lesson_id}
              className="flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition hover:shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isCompleted ? 'var(--status-success)' : 'var(--border-subtle)',
              }}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-secondary-soft)',
                      color: 'var(--accent-secondary)',
                    }}
                  >
                    Bài {idx + 1} · Tuần {lesson.week}
                  </span>

                  {isCompleted ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: 'var(--status-success)' }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Đã hoàn thành</span>
                    </span>
                  ) : (
                    <span className="text-xs text-theme-muted tabular-nums">{totalSteps} bước</span>
                  )}
                </div>

                <h3 className="text-base font-bold text-theme-primary">{lesson.title}</h3>
                <p className="mt-1 text-sm text-theme-secondary">{lesson.goal}</p>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-theme-muted">
                    <span>
                      Bước đã qua: {doneSteps}/{totalSteps}
                    </span>
                    {isCompleted && (
                      <span
                        className="inline-flex items-center gap-0.5"
                        aria-label={`${stars} sao`}
                      >
                        {[1, 2, 3].map((starNum) => (
                          <Star
                            key={starNum}
                            className="h-3.5 w-3.5"
                            fill={starNum <= stars ? '#D9A05B' : 'none'}
                            stroke={starNum <= stars ? '#D9A05B' : 'var(--border-strong)'}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${isCompleted ? 100 : percent}%`,
                        backgroundColor: isCompleted
                          ? 'var(--status-success)'
                          : 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpen(moduleId, lesson.lesson_id)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
                  style={{
                    backgroundColor: isCompleted
                      ? 'var(--accent-secondary)'
                      : 'var(--accent-primary)',
                  }}
                >
                  {isCompleted ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      <span>Ôn lại bài này</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>{hasStarted ? 'Học tiếp' : 'Bắt đầu học'}</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
