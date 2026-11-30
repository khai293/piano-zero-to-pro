import { useState } from 'react';
import { Clock, Play, Repeat, TrendingUp } from 'lucide-react';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule, DailyPlanMinutes } from '../../types/curriculum';
import { ReadableText } from './ReadableText';

export interface ModuleScheduleTabProps {
  module: CurriculumModule;
}

const PLAN_OPTIONS: DailyPlanMinutes[] = [30, 60, 90];

const PILLAR_COLORS: Record<string, { bg: string; fg: string }> = {
  TECH: { bg: 'var(--accent-primary-soft)', fg: 'var(--accent-primary)' },
  READ: { bg: 'var(--accent-secondary-soft)', fg: 'var(--accent-secondary)' },
  REP: { bg: 'var(--status-success-soft)', fg: 'var(--status-success)' },
  THEORY_EAR: { bg: 'var(--status-warning-soft)', fg: 'var(--status-warning)' },
  REVIEW: { bg: 'var(--bg-surface)', fg: 'var(--text-primary)' },
};

function extractStartingBpm(bpmRange?: string): number | null {
  if (!bpmRange) {
    return null;
  }
  const match = bpmRange.match(/(\d{2,3})/);
  if (!match) {
    return null;
  }
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ModuleScheduleTab({ module }: ModuleScheduleTabProps) {
  const { dailyPlanMinutes, setDailyPlanMinutes, launchMetronomeAtBpm } = useAppStore();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [practiceBpm, setPracticeBpm] = useState<number>(60);

  const schedule = module.daily_practice_schedule;
  const activeDayPlan =
    schedule.plan_60_min.find((day) => day.day === selectedDay) ?? schedule.plan_60_min[0];

  const handleStreakPass = () => {
    setStreakCount((prev) => {
      if (prev + 1 >= 3) {
        const nextBpm = Math.min(220, practiceBpm + 5);
        setPracticeBpm(nextBpm);
        return 0;
      }
      return prev + 1;
    });
  };

  const handleTwoMistakes = () => {
    setStreakCount(0);
    setPracticeBpm((prev) => Math.max(40, prev - 5));
  };

  return (
    <div className="space-y-6">
      {/* Plan 30 / 60 / 90 Switcher + Metronome 3x Rule Helper */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="surface-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <Clock
              className="h-5 w-5"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-theme-primary">
              Chọn Khung Thời Lượng Tập Mỗi Ngày
            </h2>
          </div>
          <p className="mb-4 text-xs text-theme-secondary">
            Khung chuẩn 60 phút có đầy đủ 7 ngày chi tiết. Nếu bận hoặc có thêm thời gian, chuyển
            sang phương án 30 phút hoặc 90 phút theo Ma trận Part 5A.
          </p>

          <div
            className="grid grid-cols-3 gap-2.5"
            role="group"
            aria-label="Chọn thời lượng lịch tập"
          >
            {PLAN_OPTIONS.map((minutes) => {
              const active = dailyPlanMinutes === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => setDailyPlanMinutes(minutes)}
                  aria-pressed={active}
                  className="min-h-[48px] rounded-xl border px-3 py-2 text-sm font-bold transition-all"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-surface-muted)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    color: active ? '#ffffff' : 'var(--text-primary)',
                  }}
                >
                  {minutes} Phút/Ngày
                </button>
              );
            })}
          </div>
        </div>

        {/* Metronome 3x Rule Interactive Helper */}
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp
                className="h-4 w-4"
                style={{ color: 'var(--accent-secondary)' }}
                aria-hidden="true"
              />
              <h3 className="text-sm font-bold text-theme-primary">Trợ lý Luật 3x (+5/-5 BPM)</h3>
            </div>
            <span
              className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-secondary-soft)',
                color: 'var(--accent-secondary)',
              }}
            >
              {practiceBpm} BPM
            </span>
          </div>

          <p className="mb-3 text-xs text-theme-secondary">
            Đúng trọn 3 lần liên tiếp → tăng +5 BPM. Vấp 2 lần liên tiếp → lùi -5 BPM.
          </p>

          <div className="mb-3 flex items-center gap-1.5">
            {[1, 2, 3].map((step) => {
              const filled = streakCount >= step;
              return (
                <div
                  key={step}
                  className="flex h-8 flex-1 items-center justify-center rounded-lg border text-xs font-bold"
                  style={{
                    backgroundColor: filled
                      ? 'var(--status-success-soft)'
                      : 'var(--bg-surface-muted)',
                    borderColor: filled ? 'var(--status-success)' : 'var(--border-subtle)',
                    color: filled ? 'var(--status-success)' : 'var(--text-muted)',
                  }}
                >
                  Lần {step}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleStreakPass}
              className="min-h-[44px] rounded-xl px-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--status-success)' }}
            >
              Đúng 1 lần
            </button>
            <button
              type="button"
              onClick={handleTwoMistakes}
              className="min-h-[44px] rounded-xl px-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--status-danger)' }}
            >
              Vấp 2x (-5)
            </button>
            <button
              type="button"
              onClick={() => launchMetronomeAtBpm(practiceBpm)}
              aria-label={`Chạy Metronome ở ${practiceBpm} BPM`}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chạy</span>
            </button>
          </div>
        </div>
      </section>

      {/* 30-Min Adaptation */}
      {dailyPlanMinutes === 30 && (
        <section className="surface-card space-y-4 rounded-2xl p-5" aria-label="Lịch tập 30 phút">
          <div>
            <h3 className="text-base font-bold text-theme-primary">
              Phương án 30 Phút/Ngày ({schedule.plan_30_min_adaptation.total_minutes} phút)
            </h3>
            <p className="mt-1 text-sm text-theme-secondary">
              {schedule.plan_30_min_adaptation.structure_per_part_5A}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="surface-muted space-y-2.5 rounded-2xl p-4">
              <h4 className="text-sm font-bold text-theme-primary">
                Ngày thường (Ngày 1–6 —{' '}
                {schedule.plan_30_min_adaptation.weekday_allocation_days_1_to_6.total_minutes}p)
              </h4>
              {(['TECH', 'READ', 'REP', 'THEORY_EAR'] as const).map((pillar) => (
                <div
                  key={pillar}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                    {pillar}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-theme-secondary">
                    {schedule.plan_30_min_adaptation.weekday_allocation_days_1_to_6[pillar]}
                  </p>
                </div>
              ))}
            </div>

            <div className="surface-muted space-y-2.5 rounded-2xl p-4">
              <h4 className="text-sm font-bold text-theme-primary">
                Cuối tuần (Ngày 7 —{' '}
                {schedule.plan_30_min_adaptation.weekend_allocation_day_7.total_minutes}p)
              </h4>
              {(['TECH', 'READ', 'REP', 'THEORY_EAR', 'REVIEW'] as const).map((pillar) => (
                <div
                  key={pillar}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                    {pillar}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-theme-secondary">
                    {schedule.plan_30_min_adaptation.weekend_allocation_day_7[pillar]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 60-Min Full 7-Day Plan */}
      {dailyPlanMinutes === 60 && activeDayPlan && (
        <section className="surface-card space-y-4 rounded-2xl p-5" aria-label="Lịch tập 60 phút">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-bold text-theme-primary">
                Lịch tập Chuẩn 60 Phút — Chi tiết Ngày 1 đến Ngày 7
              </h3>
              <p className="text-xs text-theme-secondary">
                Tổng thời lượng Ngày {activeDayPlan.day}: {activeDayPlan.total_minutes} phút
              </p>
            </div>

            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Chọn ngày tập 1 đến 7"
            >
              {schedule.plan_60_min.map((dayItem) => {
                const isSelected = dayItem.day === activeDayPlan.day;
                return (
                  <button
                    key={dayItem.day}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedDay(dayItem.day)}
                    className="font-mono-tabular min-h-[44px] min-w-[44px] rounded-xl border px-3 text-xs font-bold transition-all"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent-primary)'
                        : 'var(--bg-surface-muted)',
                      borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      color: isSelected ? '#ffffff' : 'var(--text-primary)',
                    }}
                  >
                    Ngày {dayItem.day}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="space-y-3"
            role="tabpanel"
            aria-label={`Chi tiết Ngày ${activeDayPlan.day}`}
          >
            {activeDayPlan.blocks.map((block, idx) => {
              const palette = PILLAR_COLORS[block.pillar] ?? PILLAR_COLORS.REVIEW;
              const startBpm = extractStartingBpm(block.bpm_range);

              return (
                <article
                  key={`${activeDayPlan.day}-${block.pillar}-${idx}`}
                  className="surface-muted rounded-2xl p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                        style={{ backgroundColor: palette.bg, color: palette.fg }}
                      >
                        {block.pillar}
                      </span>
                      <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                        {block.minutes} phút
                      </span>
                      {block.bpm_range && (
                        <span
                          className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {block.bpm_range} BPM
                        </span>
                      )}
                    </div>

                    {startBpm !== null && (
                      <button
                        type="button"
                        onClick={() => launchMetronomeAtBpm(startBpm)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--accent-secondary)' }}
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Metronome {startBpm} BPM</span>
                      </button>
                    )}
                  </div>

                  <ReadableText text={block.task} />
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 90-Min Adaptation */}
      {dailyPlanMinutes === 90 && (
        <section className="surface-card space-y-4 rounded-2xl p-5" aria-label="Lịch tập 90 phút">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-theme-primary">
                Phương án Tăng cường 90 Phút/Ngày ({schedule.plan_90_min_adaptation.total_minutes}{' '}
                phút)
              </h3>
              <p className="mt-1 text-sm text-theme-secondary">
                {schedule.plan_90_min_adaptation.structure_per_part_5A}
              </p>
            </div>
            <Repeat
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--accent-secondary)' }}
              aria-hidden="true"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(['TECH', 'READ', 'REP', 'THEORY_EAR', 'REVIEW'] as const).map((pillar) => (
              <div key={pillar} className="surface-muted rounded-2xl p-4">
                <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                  {pillar}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-theme-secondary">
                  {schedule.plan_90_min_adaptation.detailed_allocation[pillar]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
