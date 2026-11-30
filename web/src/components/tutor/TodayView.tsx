import { useMemo } from 'react';
import { BookOpen, Calendar, Clock, Flame, Play, ShieldCheck, Sparkles, Vault } from 'lucide-react';
import { ALL_MODULES, MASTER_TRACKER } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { ModuleId } from '../../types/curriculum';
import type { ModuleLessonFile, TutorLesson } from '../../types/lesson';
import { getTodayIsoDate } from '../../utils/vault';
import { Illustration } from '../visuals/Illustration';

export interface TodayViewProps {
  lessonFilesByModule?: Partial<Record<ModuleId, ModuleLessonFile>>;
  getLessonsForModule?: (moduleId: ModuleId) => ModuleLessonFile | undefined;
}

const PILLAR_LABELS: Record<string, string> = {
  TECH: 'Kỹ thuật',
  READ: 'Thị tấu',
  REP: 'Tác phẩm',
  THEORY_EAR: 'Lý thuyết & Tai nghe',
  REVIEW: 'Ôn tập',
};

function computeLast7DaysStats(
  practiceLog: Array<{ date: string; minutes: number }>,
  todayIso: string,
): { weeklyMinutes: number; streakDays: number; sessionCount: number } {
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(todayMs)) {
    return { weeklyMinutes: 0, streakDays: 0, sessionCount: 0 };
  }
  const sevenDaysAgoMs = todayMs - 6 * 24 * 60 * 60 * 1000;
  const practicedDates = new Set<string>();
  let weeklyMinutes = 0;
  let sessionCount = 0;

  for (const entry of practiceLog) {
    practicedDates.add(entry.date);
    const entryMs = Date.parse(`${entry.date}T00:00:00Z`);
    if (Number.isFinite(entryMs) && entryMs >= sevenDaysAgoMs && entryMs <= todayMs) {
      weeklyMinutes += entry.minutes;
      sessionCount += 1;
    }
  }

  let streakDays = 0;
  for (let offset = 0; offset < 365; offset += 1) {
    const checkDate = new Date(todayMs - offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (practicedDates.has(checkDate)) {
      streakDays += 1;
    } else if (offset === 0) {
      // If today has no session yet, continue checking yesterday so streak isn't prematurely broken
      continue;
    } else {
      break;
    }
  }

  return { weeklyMinutes, streakDays, sessionCount };
}

export function TodayView({ lessonFilesByModule, getLessonsForModule }: TodayViewProps) {
  const {
    learnerProfile,
    placementResult,
    completedModuleIds,
    lessonProgress,
    practiceLog,
    dailyPlanMinutes,
    vaultItems,
    stage3Branch,
    openModule,
    openLesson,
    setActiveView,
  } = useAppStore();

  const today = getTodayIsoDate();

  const recommendedModule = useMemo(() => {
    const completedSet = new Set(completedModuleIds);
    if (
      placementResult?.recommendedModuleId &&
      !completedSet.has(placementResult.recommendedModuleId)
    ) {
      const matched = ALL_MODULES.find((m) => m.module_id === placementResult.recommendedModuleId);
      if (matched) {
        return matched;
      }
    }

    const firstIncomplete = ALL_MODULES.find((mod) => {
      if (completedSet.has(mod.module_id)) {
        return false;
      }
      if (mod.module_id === 'M14B' && stage3Branch === 'BRANCH_A') {
        return false;
      }
      if (mod.module_id === 'M14A' && stage3Branch === 'BRANCH_B') {
        return false;
      }
      return true;
    });

    return firstIncomplete ?? ALL_MODULES[0];
  }, [completedModuleIds, placementResult, stage3Branch]);

  const moduleLessons = useMemo(() => {
    if (getLessonsForModule) {
      return getLessonsForModule(recommendedModule.module_id);
    }
    return lessonFilesByModule?.[recommendedModule.module_id];
  }, [getLessonsForModule, lessonFilesByModule, recommendedModule.module_id]);

  const nextLesson: TutorLesson | undefined = useMemo(() => {
    if (!moduleLessons || moduleLessons.lessons.length === 0) {
      return undefined;
    }
    const incomplete = moduleLessons.lessons.find(
      (lesson) => !lessonProgress[lesson.lesson_id]?.completed,
    );
    return incomplete ?? moduleLessons.lessons[0];
  }, [lessonProgress, moduleLessons]);

  const dailyPlan = useMemo(() => {
    const packages = MASTER_TRACKER.daily_time_matrix_part_5A.packages;
    if (dailyPlanMinutes === 30) {
      return packages.plan_30_min;
    }
    if (dailyPlanMinutes === 90) {
      return packages.plan_90_min;
    }
    return packages.plan_60_min;
  }, [dailyPlanMinutes]);

  const dueVaultItems = useMemo(
    () =>
      vaultItems.filter(
        (item) => item.status !== 'MASTERED_30_DAY' && item.nextReviewDate <= today,
      ),
    [today, vaultItems],
  );

  const { weeklyMinutes, streakDays, sessionCount } = useMemo(
    () => computeLast7DaysStats(practiceLog, today),
    [practiceLog, today],
  );

  const postureTip =
    recommendedModule.biomechanics_protocol.posture_checklist[0] ??
    'Thả lỏng vai, lưng thẳng và đặt ngón tay cong tự nhiên như đang ôm quả bóng nhỏ.';

  const learnerName = learnerProfile.name.trim() || 'bạn';
  const completedLessonsInModule =
    moduleLessons?.lessons.filter((l) => lessonProgress[l.lesson_id]?.completed).length ?? 0;

  return (
    <div className="space-y-6">
      {/* Greeting & Primary CTA Hero */}
      <section
        className="rounded-3xl border p-6 shadow-xs sm:p-7"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Illustration id="tutor-avatar" size="avatar" />
            <div className="space-y-1.5">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Gia sư hôm nay</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-theme-primary sm:text-3xl">
                Chào {learnerName}, cùng ngồi vào đàn nhé!
              </h1>
              <p className="text-sm text-theme-secondary">
                Mô-đun hiện tại:{' '}
                <strong className="text-theme-primary">
                  {recommendedModule.module_id} — {recommendedModule.title}
                </strong>{' '}
                ({recommendedModule.abrsm_equivalent})
              </p>
              {nextLesson && (
                <p className="text-sm text-theme-secondary">
                  Bài gợi ý: <strong className="text-theme-primary">{nextLesson.title}</strong> ·{' '}
                  {completedLessonsInModule}/{moduleLessons?.lessons.length ?? 0} bài đã xong
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {nextLesson ? (
              <button
                type="button"
                onClick={() => openLesson(recommendedModule.module_id, nextLesson.lesson_id)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Play className="h-4 w-4" />
                <span>Tiếp tục bài học</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openModule(recommendedModule.module_id)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <BookOpen className="h-4 w-4" />
                <span>Vào mô-đun {recommendedModule.module_id}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openModule(recommendedModule.module_id)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold text-theme-primary transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <span>Xem tất cả bài trong mô-đun</span>
            </button>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-theme-muted">
            <Flame className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <span>Chuỗi ngày tập liên tiếp</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-theme-primary">
            {streakDays} ngày
          </p>
          <p className="mt-0.5 text-xs text-theme-secondary">
            Duy trì đều mỗi ngày quan trọng hơn tập dồn
          </p>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-theme-muted">
            <Clock className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
            <span>Thời gian tập 7 ngày qua</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-theme-primary">
            {weeklyMinutes} phút
          </p>
          <p className="mt-0.5 text-xs text-theme-secondary">
            {sessionCount} phiên tập đã ghi nhận
          </p>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-theme-muted">
            <Vault className="h-4 w-4" style={{ color: 'var(--status-warning)' }} />
            <span>Tác phẩm đến hạn ôn (Vault)</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-theme-primary">
            {dueVaultItems.length} bài
          </p>
          <p className="mt-0.5 text-xs text-theme-secondary">
            {dueVaultItems.length > 0
              ? 'Nên ôn lại đầu buổi để giữ trí nhớ cơ bắp'
              : 'Tuyệt vời! Không có bài nào bị quá hạn'}
          </p>
        </div>
      </section>

      {/* Daily Plan & Posture / Vault */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's Plan */}
        <section
          className="rounded-2xl border p-5 lg:col-span-2"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
              <h2 className="text-lg font-bold text-theme-primary">
                Kế hoạch hôm nay ({dailyPlan.total_minutes} phút)
              </h2>
            </div>
            <span className="text-xs text-theme-muted">Theo gói {dailyPlanMinutes} phút/ngày</span>
          </div>

          <div className="space-y-2.5">
            {dailyPlan.blocks.map((block) => (
              <div
                key={block.pillar}
                className="flex items-start justify-between gap-3 rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div>
                  <p className="text-sm font-bold text-theme-primary">
                    {PILLAR_LABELS[block.pillar] ?? block.pillar}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-theme-secondary">
                    {block.note}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: 'var(--accent-secondary-soft)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  {block.minutes} phút
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Right column: Vault due + Posture tip */}
        <div className="space-y-5">
          <section
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" style={{ color: 'var(--status-success)' }} />
              <h2 className="text-base font-bold text-theme-primary">Nhắc tư thế & An toàn tay</h2>
            </div>
            <p className="text-sm leading-relaxed text-theme-secondary">{postureTip}</p>
            <p className="mt-2 text-xs text-theme-muted">
              {recommendedModule.biomechanics_protocol.safety_warning}
            </p>
          </section>

          <section
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-theme-primary">Kho Ôn Tập (Vault)</h2>
              <span
                className="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor:
                    dueVaultItems.length > 0
                      ? 'var(--status-warning-soft)'
                      : 'var(--status-success-soft)',
                  color:
                    dueVaultItems.length > 0 ? 'var(--status-warning)' : 'var(--status-success)',
                }}
              >
                {dueVaultItems.length} đến hạn
              </span>
            </div>

            {dueVaultItems.length > 0 ? (
              <ul className="space-y-2">
                {dueVaultItems.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <p className="font-semibold text-theme-primary">{item.pieceTitle}</p>
                    <p className="text-theme-muted">
                      Chu kỳ {item.currentIntervalDay} ngày · {item.targetBpm}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-theme-secondary">
                Tất cả tác phẩm trong kho đều đang đúng lịch ôn tập.
              </p>
            )}

            <button
              type="button"
              onClick={() => setActiveView('vault')}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold text-theme-primary transition hover:opacity-90"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface-elevated)',
              }}
            >
              Mở Kho Ôn Tập
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
