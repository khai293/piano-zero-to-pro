import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Keyboard,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule } from '../../types/curriculum';
import { ReadableText } from './ReadableText';

export interface ModuleTheoryEarTabProps {
  module: CurriculumModule;
}

type DrillSelfGrade = 'pass' | 'retry' | null;

export function ModuleTheoryEarTab({ module }: ModuleTheoryEarTabProps) {
  const { setToolkitOpen } = useAppStore();
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [drillGrades, setDrillGrades] = useState<Record<number, DrillSelfGrade>>({});

  const toggleReveal = (index: number) => {
    setRevealedAnswers((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const setGrade = (index: number, grade: DrillSelfGrade) => {
    setDrillGrades((prev) => ({ ...prev, [index]: prev[index] === grade ? null : grade }));
  };

  return (
    <div className="space-y-6">
      {/* 3-Step Theory & Keyboard Drill */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3" aria-label="Nhạc lý 3 bước">
        <article className="surface-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2">
            <span
              className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              BƯỚC 1
            </span>
            <h2 className="text-base font-bold text-theme-primary">
              Bản chất Nhạc lý (Giải thích trực quan)
            </h2>
          </div>
          <ReadableText text={module.theory_and_ear.concept_plain_vietnamese} />
        </article>

        <article className="callout-tip rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2">
            <Lightbulb
              className="h-4 w-4"
              style={{ color: 'var(--accent-secondary)' }}
              aria-hidden="true"
            />
            <span
              className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-secondary)',
              }}
            >
              BƯỚC 2
            </span>
            <h2 className="text-base font-bold text-theme-primary">Tại sao quan trọng?</h2>
          </div>
          <ReadableText text={module.theory_and_ear.why_it_matters} />
        </article>

        <article className="surface-card rounded-2xl p-5 lg:col-span-3">
          <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Keyboard
                className="h-5 w-5"
                style={{ color: 'var(--accent-primary)' }}
                aria-hidden="true"
              />
              <span
                className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                BƯỚC 3
              </span>
              <h2 className="text-base font-bold text-theme-primary">
                Bài tập Thực hành 5 Phút trên Phím đàn
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setToolkitOpen(true)}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-secondary)' }}
            >
              Mở Đàn Piano Mini & Metronome
            </button>
          </div>
          <div className="surface-muted rounded-2xl p-4 sm:p-5">
            <ReadableText text={module.theory_and_ear.keyboard_drill_5min} />
          </div>
        </article>
      </section>

      {/* Interactive Ear Training Drills */}
      <section className="space-y-4" aria-labelledby="ear-drills-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Headphones
              className="h-5 w-5"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <h2 id="ear-drills-heading" className="text-lg font-bold text-theme-primary">
              Bài tập Cảm âm & Tiết tấu ({module.theory_and_ear.ear_training_drills.length} bài)
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-theme-muted">
            Đã đạt: {Object.values(drillGrades).filter((g) => g === 'pass').length}/
            {module.theory_and_ear.ear_training_drills.length}
          </span>
        </div>

        <div className="space-y-4">
          {module.theory_and_ear.ear_training_drills.map((drill, idx) => {
            const isRevealed = Boolean(revealedAnswers[idx]);
            const grade = drillGrades[idx] ?? null;

            return (
              <article
                key={`${module.module_id}-drill-${idx}`}
                className="surface-card rounded-2xl p-5"
                style={{
                  borderColor:
                    grade === 'pass'
                      ? 'var(--status-success)'
                      : grade === 'retry'
                        ? 'var(--status-warning)'
                        : 'var(--border-subtle)',
                }}
              >
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-theme-primary">{drill.drill_name}</h3>
                  {grade && (
                    <span
                      className="rounded-full px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor:
                          grade === 'pass'
                            ? 'var(--status-success-soft)'
                            : 'var(--status-warning-soft)',
                        color: grade === 'pass' ? 'var(--status-success)' : 'var(--status-warning)',
                      }}
                    >
                      {grade === 'pass' ? 'Đạt chuẩn' : 'Cần luyện thêm'}
                    </span>
                  )}
                </div>

                <ReadableText text={drill.instructions} />

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReveal(idx)}
                    aria-expanded={isRevealed}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: isRevealed
                        ? 'var(--accent-primary-soft)'
                        : 'var(--bg-surface-muted)',
                      borderColor: isRevealed ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      color: isRevealed ? 'var(--accent-primary)' : 'var(--text-primary)',
                    }}
                  >
                    {isRevealed ? (
                      <>
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        <span>Ẩn đáp án tự chấm</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Xem đáp án tự chấm</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setGrade(idx, 'pass')}
                    aria-pressed={grade === 'pass'}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor:
                        grade === 'pass' ? 'var(--status-success)' : 'var(--bg-surface)',
                      borderColor:
                        grade === 'pass' ? 'var(--status-success)' : 'var(--border-subtle)',
                      color: grade === 'pass' ? '#ffffff' : 'var(--status-success)',
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Đạt chuẩn (&ge; 80%)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGrade(idx, 'retry')}
                    aria-pressed={grade === 'retry'}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor:
                        grade === 'retry' ? 'var(--status-warning)' : 'var(--bg-surface)',
                      borderColor:
                        grade === 'retry' ? 'var(--status-warning)' : 'var(--border-subtle)',
                      color: grade === 'retry' ? '#ffffff' : 'var(--status-warning)',
                    }}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Cần luyện thêm</span>
                  </button>
                </div>

                {isRevealed && (
                  <div
                    className="mt-4 rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-theme-primary">
                      Đáp án & Hướng dẫn Tự chấm
                    </p>
                    <ReadableText text={drill.self_check_answer} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
