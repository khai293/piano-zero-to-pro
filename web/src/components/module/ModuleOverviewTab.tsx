import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CalendarDays,
  CheckSquare,
  RotateCcw,
  ShieldCheck,
  Square,
  Timer,
} from 'lucide-react';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule } from '../../types/curriculum';
import { ReadableText } from './ReadableText';

export interface ModuleOverviewTabProps {
  module: CurriculumModule;
}

const OUTCOME_LABELS: Array<{ key: keyof CurriculumModule['learning_outcomes']; label: string }> = [
  { key: 'tech', label: 'Kỹ thuật & Cơ học (TECH)' },
  { key: 'read', label: 'Đọc nhạc & Thị tấu (READ)' },
  { key: 'theory', label: 'Nhạc lý ứng dụng (THEORY)' },
  { key: 'ear', label: 'Cảm âm & Tiết tấu (EAR)' },
  { key: 'rep', label: 'Tác phẩm thực chiến (REP)' },
];

export function ModuleOverviewTab({ module }: ModuleOverviewTabProps) {
  const {
    moduleOutcomeChecks,
    toggleOutcomeCheck,
    postureChecklistChecks,
    togglePostureCheck,
    resetPostureChecks,
  } = useAppStore();

  const [postureSecondsLeft, setPostureSecondsLeft] = useState<number>(
    module.biomechanics_protocol.anti_injury_posture_checklist_30s.duration_seconds || 30,
  );
  const [postureTimerRunning, setPostureTimerRunning] = useState(false);

  useEffect(() => {
    setPostureSecondsLeft(
      module.biomechanics_protocol.anti_injury_posture_checklist_30s.duration_seconds || 30,
    );
    setPostureTimerRunning(false);
  }, [
    module.module_id,
    module.biomechanics_protocol.anti_injury_posture_checklist_30s.duration_seconds,
  ]);

  useEffect(() => {
    if (!postureTimerRunning) {
      return;
    }
    const id = window.setInterval(() => {
      setPostureSecondsLeft((prev) => {
        if (prev <= 1) {
          setPostureTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [postureTimerRunning]);

  const outcomeChecks = moduleOutcomeChecks[module.module_id] ?? {};
  const glossaryEntries = Object.entries(module.glossary_first_use_vietnamese ?? {});

  const executionNotes =
    module.beginner_execution_notes ||
    module.stage_1_execution_notes ||
    module.stage_2_execution_notes ||
    module.stage_3_execution_notes ||
    module.stage_4_execution_notes ||
    module.stage_5_execution_notes;

  return (
    <div className="space-y-6">
      {/* Learning outcomes checklist */}
      <section className="surface-card rounded-2xl p-5" aria-labelledby="outcomes-heading">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 id="outcomes-heading" className="text-lg font-bold text-theme-primary">
            Mục tiêu đầu ra 5 Trụ cột
          </h2>
          <span className="font-mono-tabular text-xs font-semibold text-theme-muted">
            {OUTCOME_LABELS.filter((item) => outcomeChecks[item.key]).length}/
            {OUTCOME_LABELS.length} đạt
          </span>
        </div>

        <div className="space-y-2.5">
          {OUTCOME_LABELS.map((item) => {
            const checked = Boolean(outcomeChecks[item.key]);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleOutcomeCheck(module.module_id, item.key)}
                aria-pressed={checked}
                className="flex min-h-[44px] w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors"
                style={{
                  backgroundColor: checked
                    ? 'var(--status-success-soft)'
                    : 'var(--bg-surface-muted)',
                  borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
                }}
              >
                <span
                  className="mt-0.5 shrink-0"
                  style={{
                    color: checked ? 'var(--status-success)' : 'var(--text-muted)',
                  }}
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wide text-theme-primary">
                    {item.label}
                  </div>
                  <p className="text-sm leading-relaxed text-theme-secondary">
                    {module.learning_outcomes[item.key]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Biomechanics & Anti-injury safety protocol */}
      <section className="surface-card space-y-5 rounded-2xl p-5" aria-labelledby="biomech-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5"
              style={{ color: 'var(--accent-secondary)' }}
              aria-hidden="true"
            />
            <h2 id="biomech-heading" className="text-lg font-bold text-theme-primary">
              Giao thức Cơ học & Chống Chấn thương
            </h2>
          </div>
        </div>

        {/* Prominent Safety Warning */}
        <div
          role="alert"
          className="callout-safety flex items-start gap-3.5 rounded-2xl p-4 sm:p-5"
          style={{ color: 'var(--text-primary)' }}
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0"
            style={{ color: 'var(--status-danger)' }}
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <p
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--status-danger)' }}
            >
              Cảnh báo An toàn Bắt buộc
            </p>
            <ReadableText
              text={module.biomechanics_protocol.safety_warning}
              className="!text-theme-primary"
            />
          </div>
        </div>

        {/* Laws applied */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-theme-muted">
            Quy luật áp dụng
          </p>
          <div className="flex flex-wrap gap-2">
            {module.biomechanics_protocol.laws_applied.map((law) => (
              <span
                key={law}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {law}
              </span>
            ))}
          </div>
        </div>

        {/* Mechanics guide */}
        <div className="surface-muted rounded-2xl p-4 sm:p-5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-theme-primary">
            Hướng dẫn cơ học thực hành
          </p>
          <ReadableText text={module.biomechanics_protocol.mechanics_guide_vietnamese} />
        </div>

        {/* Interactive 30s posture checklist */}
        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-bold text-theme-primary">
                Checklist Tư thế{' '}
                {module.biomechanics_protocol.anti_injury_posture_checklist_30s.duration_seconds}s
                trước khi đàn
              </h3>
              <p className="text-xs text-theme-secondary">
                {module.biomechanics_protocol.anti_injury_posture_checklist_30s.frequency}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (postureSecondsLeft === 0) {
                    setPostureSecondsLeft(
                      module.biomechanics_protocol.anti_injury_posture_checklist_30s
                        .duration_seconds || 30,
                    );
                  }
                  setPostureTimerRunning((prev) => !prev);
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-secondary)' }}
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono-tabular">
                  {postureTimerRunning
                    ? `Đang đếm: ${postureSecondsLeft}s`
                    : `Đếm ${postureSecondsLeft}s`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetPostureChecks();
                  setPostureTimerRunning(false);
                  setPostureSecondsLeft(
                    module.biomechanics_protocol.anti_injury_posture_checklist_30s
                      .duration_seconds || 30,
                  );
                }}
                aria-label="Đặt lại checklist tư thế 30 giây"
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {module.biomechanics_protocol.anti_injury_posture_checklist_30s.items.map(
              (item, idx) => {
                const key = `${module.module_id}-posture-${idx}`;
                const checked = Boolean(postureChecklistChecks[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => togglePostureCheck(key)}
                    aria-pressed={checked}
                    className="flex min-h-[44px] w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors"
                    style={{
                      backgroundColor: checked ? 'var(--status-success-soft)' : 'var(--bg-surface)',
                      borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
                    }}
                  >
                    <span
                      className="mt-0.5 shrink-0"
                      style={{ color: checked ? 'var(--status-success)' : 'var(--text-muted)' }}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-theme-primary">{item.body_part}</div>
                      <p className="text-xs leading-relaxed text-theme-secondary">{item.check}</p>
                    </div>
                  </button>
                );
              },
            )}
          </div>
        </div>
      </section>

      {/* Weekly roadmap timeline */}
      <section className="surface-card rounded-2xl p-5" aria-labelledby="roadmap-timeline-heading">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays
            className="h-5 w-5"
            style={{ color: 'var(--accent-primary)' }}
            aria-hidden="true"
          />
          <h2 id="roadmap-timeline-heading" className="text-lg font-bold text-theme-primary">
            Lộ trình theo Tuần ({module.weekly_roadmap.length} chặng)
          </h2>
        </div>

        <ol className="space-y-4">
          {module.weekly_roadmap.map((entry, index) => {
            const label = entry.week_range ? entry.week_range : `Tuần ${entry.week ?? index + 1}`;
            return (
              <li key={`${label}-${index}`} className="surface-muted rounded-2xl p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {label}
                  </span>
                  <h3 className="flex-1 text-sm font-bold text-theme-primary">{entry.theme}</h3>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {(['TECH', 'READ', 'THEORY', 'EAR', 'REP'] as const).map((pillar) => (
                    <div
                      key={pillar}
                      className="rounded-xl border p-2.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <span className="font-mono-tabular text-[11px] font-bold text-theme-primary">
                        {pillar}
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-theme-secondary">
                        {entry.focus_by_pillar[pillar]}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="mt-3 rounded-xl border px-3 py-2 text-xs"
                  style={{
                    backgroundColor: 'var(--status-success-soft)',
                    borderColor: 'var(--status-success)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="font-bold">Cột mốc đạt được: </span>
                  <span>{entry.week_milestone}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Stage Execution Notes & Glossary */}
      {(executionNotes || glossaryEntries.length > 0) && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {executionNotes && (
            <div className="surface-card rounded-2xl p-5">
              <h3 className="mb-3 text-base font-bold text-theme-primary">
                Ghi chú Thực thi Giai đoạn
              </h3>
              <div className="space-y-3 text-xs leading-relaxed text-theme-secondary">
                {Object.entries(executionNotes).map(([key, val]) => (
                  <div key={key} className="surface-muted rounded-xl p-3">
                    <div className="mb-1 font-mono-tabular text-[11px] font-bold uppercase text-theme-primary">
                      {key.replaceAll('_', ' ')}
                    </div>
                    {Array.isArray(val) ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {val.map((line, i) => (
                          <li key={i}>{String(line)}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{String(val)}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {glossaryEntries.length > 0 && (
            <div className="surface-card rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <BookMarked
                  className="h-4 w-4"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <h3 className="text-base font-bold text-theme-primary">
                  Từ điển Thuật ngữ trong Học phần
                </h3>
              </div>
              <dl className="max-h-96 space-y-2.5 overflow-y-auto pr-1 text-xs">
                {glossaryEntries.map(([term, def]) => (
                  <div key={term} className="surface-muted rounded-xl p-3">
                    <dt className="font-bold text-theme-primary">{term}</dt>
                    <dd className="mt-0.5 leading-relaxed text-theme-secondary">{def}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
