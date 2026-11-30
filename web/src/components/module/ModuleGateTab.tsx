import { useState } from 'react';
import { Award, CheckCircle2, CheckSquare, ShieldCheck, Square } from 'lucide-react';
import { getStageMetadata } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule } from '../../types/curriculum';

export interface ModuleGateTabProps {
  module: CurriculumModule;
}

export function ModuleGateTab({ module }: ModuleGateTabProps) {
  const { openGate, completedGateIds } = useAppStore();
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});

  const stageMeta = getStageMetadata(module.stage_id);
  const gatePassed = stageMeta ? completedGateIds.includes(stageMeta.gateId) : false;

  const toggleCriterion = (index: number) => {
    setCheckedCriteria((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="space-y-6">
      {/* Mastery Gate Criteria Checklist */}
      <section
        className="surface-card space-y-4 rounded-2xl p-5"
        aria-labelledby="module-gate-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="module-gate-heading" className="text-lg font-bold text-theme-primary">
            Tiêu chí Tự chấm Hoàn thành {module.module_id}
          </h2>
          <span className="font-mono-tabular text-xs font-semibold text-theme-muted">
            {module.mastery_gate_criteria.filter((_, idx) => checkedCriteria[idx]).length}/
            {module.mastery_gate_criteria.length} đạt
          </span>
        </div>

        <div className="space-y-2.5">
          {module.mastery_gate_criteria.map((criterion, idx) => {
            const checked = Boolean(checkedCriteria[idx]);
            return (
              <button
                key={`${module.module_id}-crit-${idx}`}
                type="button"
                onClick={() => toggleCriterion(idx)}
                aria-pressed={checked}
                className="flex min-h-[48px] w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors"
                style={{
                  backgroundColor: checked
                    ? 'var(--status-success-soft)'
                    : 'var(--bg-surface-muted)',
                  borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
                }}
              >
                <span
                  className="mt-0.5 shrink-0"
                  style={{ color: checked ? 'var(--status-success)' : 'var(--text-muted)' }}
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-theme-primary">{criterion.metric}</div>
                  <p className="text-xs leading-relaxed text-theme-secondary">
                    {criterion.threshold}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* QA Audit Summary */}
      <section className="surface-card rounded-2xl p-5" aria-labelledby="qa-summary-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5"
              style={{ color: 'var(--status-success)' }}
              aria-hidden="true"
            />
            <h2 id="qa-summary-heading" className="text-base font-bold text-theme-primary">
              Báo cáo Kiểm định Chất lượng (QA Audit)
            </h2>
          </div>

          <span
            className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: 'var(--status-success-soft)',
              color: 'var(--status-success)',
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {module.qa_audit.status} {module.qa_audit.score}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-theme-secondary">{module.qa_audit.notes}</p>
      </section>

      {/* Stage Gate CTA */}
      {stageMeta && (
        <section
          className="flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center"
          style={{
            backgroundColor: gatePassed ? 'var(--status-success-soft)' : 'var(--bg-surface-muted)',
            borderColor: gatePassed ? 'var(--status-success)' : 'var(--border-strong)',
          }}
        >
          <div className="flex items-start gap-3">
            <Award
              className="mt-0.5 h-6 w-6 shrink-0"
              style={{ color: gatePassed ? 'var(--status-success)' : 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-bold text-theme-primary">
                Cổng Kiểm Duyệt Giai đoạn: {stageMeta.gateId}
              </h3>
              <p className="mt-0.5 text-xs text-theme-secondary">
                {gatePassed
                  ? `Bạn đã vượt qua ${stageMeta.gateId}. Có thể xem lại rubric hoặc tiếp tục giai đoạn mới.`
                  : `Sau khi hoàn thành các học phần thuộc ${stageMeta.stageId}, hãy kiểm tra toàn diện tại ${stageMeta.gateId}.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openGate(stageMeta.gateId)}
            className="min-h-[44px] shrink-0 rounded-xl px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{
              backgroundColor: gatePassed ? 'var(--status-success)' : 'var(--accent-primary)',
            }}
          >
            Mở {stageMeta.gateId}
          </button>
        </section>
      )}
    </div>
  );
}
