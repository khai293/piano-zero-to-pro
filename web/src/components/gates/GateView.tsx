import {
  Archive,
  ArrowLeft,
  Award,
  CheckCircle2,
  CheckSquare,
  Circle,
  GitBranch,
  ShieldCheck,
  Square,
} from 'lucide-react';
import {
  ALL_GATES,
  getGateById,
  getModuleById,
  isGate3Branching,
} from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type {
  GateCriterion,
  GateId,
  GateRubricItem,
  ModuleId,
  SpacedRepetitionVaultRules,
} from '../../types/curriculum';

export interface GateViewProps {
  gateId?: GateId;
}

function extractReferencedModuleIds(text: string): ModuleId[] {
  const matches = text.match(/\bM(?:0[1-9]|1[0-3]|14[AB]|1[5-9]|2[0-4])\b/g);
  if (!matches) {
    return [];
  }
  const unique = Array.from(new Set(matches));
  return unique.filter((id): id is ModuleId => Boolean(getModuleById(id)));
}

export function GateView({ gateId }: GateViewProps) {
  const {
    selectedGateId,
    setSelectedGateId,
    completedGateIds,
    toggleGateCompleted,
    gateRubricChecks,
    toggleGateRubricCheck,
    stage3Branch,
    setStage3Branch,
    openModule,
    setActiveView,
  } = useAppStore();

  const resolvedGateId = gateId ?? selectedGateId;
  const gate = getGateById(resolvedGateId) ?? ALL_GATES[0];
  const isGatePassed = completedGateIds.includes(gate.gate_id);
  const rubricChecks = gateRubricChecks[gate.gate_id] ?? {};

  const vaultRules: SpacedRepetitionVaultRules | undefined = isGate3Branching(gate)
    ? gate.practice_readiness.spaced_repetition_vault_rules
    : (gate.spaced_repetition_vault_rules ??
      gate.practice_readiness?.spaced_repetition_vault_rules);

  const readinessSummary = !isGate3Branching(gate)
    ? (gate.practice_readiness_summary ?? gate.practice_readiness?.pass_criteria_summary ?? [])
    : [];

  const renderCriterionCard = (criterion: GateCriterion) => (
    <article key={criterion.criterion_id} className="surface-muted space-y-2 rounded-2xl p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="font-mono-tabular rounded-lg px-2 py-0.5 text-xs font-bold"
          style={{
            backgroundColor: 'var(--accent-primary-soft)',
            color: 'var(--accent-primary)',
          }}
        >
          {criterion.criterion_id}
        </span>
        <h3 className="text-sm font-bold text-theme-primary">{criterion.name}</h3>
      </div>
      <p className="text-sm leading-relaxed text-theme-secondary">{criterion.requirement}</p>
      <div
        className="rounded-xl border px-3 py-2 text-xs font-medium"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <span className="font-bold">Ngưỡng định lượng: </span>
        {criterion.quantitative_threshold}
      </div>
    </article>
  );

  const renderRubricList = (items: GateRubricItem[], keyPrefix: string) => (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const key = `${keyPrefix}-${idx}`;
        const checked = Boolean(rubricChecks[key]);
        const referencedModules = extractReferencedModuleIds(item.remediation_if_fail);

        return (
          <article
            key={key}
            className="rounded-2xl border p-4 transition-colors"
            style={{
              backgroundColor: checked ? 'var(--status-success-soft)' : 'var(--bg-surface-muted)',
              borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => toggleGateRubricCheck(gate.gate_id, key)}
                aria-pressed={checked}
                aria-label={`Đánh dấu mục rubric: ${item.check_item}`}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: checked ? 'var(--status-success)' : 'var(--bg-surface)',
                  borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
                  color: checked ? '#ffffff' : 'var(--text-muted)',
                }}
              >
                {checked ? (
                  <CheckSquare className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Square className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <h4 className="text-sm font-bold leading-snug text-theme-primary">
                  {item.check_item}
                </h4>
                <p className="text-xs leading-relaxed text-theme-secondary">
                  <strong style={{ color: 'var(--status-success)' }}>Điều kiện ĐẠT: </strong>
                  {item.pass_condition}
                </p>
                <div
                  className="rounded-xl border p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--status-warning)' }}>Nếu chưa đạt: </strong>
                    {item.remediation_if_fail}
                  </div>
                  {referencedModules.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {referencedModules.map((modId) => (
                        <button
                          key={modId}
                          type="button"
                          onClick={() => openModule(modId)}
                          className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                          style={{ backgroundColor: 'var(--accent-secondary)' }}
                        >
                          Mở {modId} để ôn lại
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Gate Navigation & Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveView('roadmap')}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại Lộ trình</span>
        </button>

        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Chuyển đổi Cổng kiểm duyệt"
        >
          {ALL_GATES.map((item) => {
            const active = item.gate_id === gate.gate_id;
            const passed = completedGateIds.includes(item.gate_id);
            return (
              <button
                key={item.gate_id}
                type="button"
                onClick={() => setSelectedGateId(item.gate_id)}
                aria-pressed={active}
                className="font-mono-tabular flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : passed
                      ? 'var(--status-success-soft)'
                      : 'var(--bg-surface)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : passed
                      ? 'var(--status-success)'
                      : 'var(--border-subtle)',
                  color: active
                    ? '#ffffff'
                    : passed
                      ? 'var(--status-success)'
                      : 'var(--text-primary)',
                }}
              >
                <span>{item.gate_id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gate Header */}
      <header className="surface-card space-y-4 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {gate.gate_id}
              </span>
              <span
                className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-secondary-soft)',
                  color: 'var(--accent-secondary)',
                }}
              >
                {gate.stage_id}
              </span>
              <span
                className="font-mono-tabular inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-success-soft)',
                  color: 'var(--status-success)',
                }}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {gate.qa_audit.status} {gate.qa_audit.score}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold text-theme-primary sm:text-3xl">
              {gate.title}
            </h1>
            <p className="text-sm leading-relaxed text-theme-secondary">{gate.passing_rule}</p>
          </div>

          <button
            type="button"
            onClick={() => toggleGateCompleted(gate.gate_id)}
            aria-pressed={isGatePassed}
            className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold transition-all"
            style={{
              backgroundColor: isGatePassed ? 'var(--status-success)' : 'var(--accent-primary)',
              borderColor: isGatePassed ? 'var(--status-success)' : 'var(--accent-primary)',
              color: '#ffffff',
            }}
          >
            {isGatePassed ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Circle className="h-5 w-5" aria-hidden="true" />
            )}
            <span>
              {isGatePassed ? `Đã Đạt Cổng ${gate.gate_id}` : 'Đánh dấu Đạt Cổng Kiểm Duyệt'}
            </span>
          </button>
        </div>
      </header>

      {/* Branching GATE_3 vs Standard Gate Content */}
      {isGate3Branching(gate) ? (
        <div className="space-y-6">
          {/* Common Requirement */}
          <section
            className="surface-card space-y-3 rounded-2xl p-5"
            aria-labelledby="gate3-common-heading"
          >
            <div className="flex items-center gap-2">
              <Award
                className="h-5 w-5"
                style={{ color: 'var(--accent-primary)' }}
                aria-hidden="true"
              />
              <h2 id="gate3-common-heading" className="text-lg font-bold text-theme-primary">
                Yêu cầu Chung Bắt buộc (70% Lõi chung)
              </h2>
            </div>
            {renderCriterionCard(gate.common_requirement)}
          </section>

          {/* Branch Switcher inside GATE_3 */}
          <section
            className="surface-card space-y-4 rounded-2xl p-5"
            aria-labelledby="gate3-branch-heading"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <GitBranch
                  className="h-5 w-5"
                  style={{ color: 'var(--accent-secondary)' }}
                  aria-hidden="true"
                />
                <h2 id="gate3-branch-heading" className="text-lg font-bold text-theme-primary">
                  Phần thi Theo Nhánh Chuyên sâu (30% Tự chọn)
                </h2>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhánh thi GATE_3">
                <button
                  type="button"
                  onClick={() => setStage3Branch('BRANCH_A')}
                  aria-pressed={stage3Branch === 'BRANCH_A'}
                  className="min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      stage3Branch === 'BRANCH_A'
                        ? 'var(--accent-primary)'
                        : 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: stage3Branch === 'BRANCH_A' ? '#ffffff' : 'var(--text-primary)',
                  }}
                >
                  Nhánh A: Cổ điển
                </button>
                <button
                  type="button"
                  onClick={() => setStage3Branch('BRANCH_B')}
                  aria-pressed={stage3Branch === 'BRANCH_B'}
                  className="min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      stage3Branch === 'BRANCH_B'
                        ? 'var(--accent-secondary)'
                        : 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: stage3Branch === 'BRANCH_B' ? '#ffffff' : 'var(--text-primary)',
                  }}
                >
                  Nhánh B: Hiện đại & Jazz
                </button>
                <button
                  type="button"
                  onClick={() => setStage3Branch('BOTH')}
                  aria-pressed={stage3Branch === 'BOTH'}
                  className="min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      stage3Branch === 'BOTH' ? 'var(--text-primary)' : 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: stage3Branch === 'BOTH' ? 'var(--bg-surface)' : 'var(--text-primary)',
                  }}
                >
                  Xem cả 2 nhánh
                </button>
              </div>
            </div>

            {/* Branch A Section */}
            {(stage3Branch === 'BRANCH_A' || stage3Branch === 'BOTH') && (
              <div
                className="space-y-4 border-t pt-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <h3 className="text-base font-bold" style={{ color: 'var(--accent-primary)' }}>
                  {gate.branch_a_classical.branch_name}
                </h3>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {gate.branch_a_classical.criteria.map(renderCriterionCard)}
                </div>
                <div className="surface-muted rounded-2xl p-4 text-xs leading-relaxed">
                  <div className="font-bold text-theme-primary">Yêu cầu Thực chiến Nhánh A:</div>
                  <p className="mt-1 text-theme-secondary">
                    {
                      gate.practice_readiness.pass_criteria_by_branch.branch_a_classical
                        .performance_requirement
                    }
                  </p>
                  <p className="mt-1 text-theme-secondary">
                    <strong>Phân tích: </strong>
                    {
                      gate.practice_readiness.pass_criteria_by_branch.branch_a_classical
                        .analysis_requirement
                    }
                  </p>
                </div>
                <h4 className="text-sm font-bold text-theme-primary">
                  Bảng Tự chấm Rubric — Nhánh A
                </h4>
                {renderRubricList(gate.branch_a_classical.self_check_rubric, 'branch-a')}
              </div>
            )}

            {/* Branch B Section */}
            {(stage3Branch === 'BRANCH_B' || stage3Branch === 'BOTH') && (
              <div
                className="space-y-4 border-t pt-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <h3 className="text-base font-bold" style={{ color: 'var(--accent-secondary)' }}>
                  {gate.branch_b_modern_jazz.branch_name}
                </h3>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {gate.branch_b_modern_jazz.criteria.map(renderCriterionCard)}
                </div>
                <div className="surface-muted rounded-2xl p-4 text-xs leading-relaxed">
                  <div className="font-bold text-theme-primary">Yêu cầu Thực chiến Nhánh B:</div>
                  <p className="mt-1 text-theme-secondary">
                    {
                      gate.practice_readiness.pass_criteria_by_branch.branch_b_modern_jazz
                        .performance_requirement
                    }
                  </p>
                  <p className="mt-1 text-theme-secondary">
                    <strong>Phân tích: </strong>
                    {
                      gate.practice_readiness.pass_criteria_by_branch.branch_b_modern_jazz
                        .analysis_requirement
                    }
                  </p>
                </div>
                <h4 className="text-sm font-bold text-theme-primary">
                  Bảng Tự chấm Rubric — Nhánh B
                </h4>
                {renderRubricList(gate.branch_b_modern_jazz.self_check_rubric, 'branch-b')}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Standard Gate Quantitative Criteria */}
          <section
            className="surface-card space-y-4 rounded-2xl p-5"
            aria-labelledby="std-criteria-heading"
          >
            <h2 id="std-criteria-heading" className="text-lg font-bold text-theme-primary">
              Tiêu chí Định lượng Bắt buộc ({gate.criteria.length} tiêu chí)
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {gate.criteria.map(renderCriterionCard)}
            </div>

            {readinessSummary.length > 0 && (
              <div className="surface-muted rounded-2xl p-4">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-theme-primary">
                  Tóm tắt Sẵn sàng Vượt cổng
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {readinessSummary.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border p-3"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="text-xs font-bold text-theme-primary">{item.criterion}</div>
                      <p className="mt-1 text-xs leading-relaxed text-theme-secondary">
                        {item.requirement}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Standard Gate Interactive Rubric */}
          <section
            className="surface-card space-y-4 rounded-2xl p-5"
            aria-labelledby="std-rubric-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="std-rubric-heading" className="text-lg font-bold text-theme-primary">
                Bảng Tự chấm Rubric & Đường dẫn Ôn tập
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-theme-muted">
                {
                  gate.self_check_rubric.filter((_, idx) => Boolean(rubricChecks[`std-${idx}`]))
                    .length
                }
                /{gate.self_check_rubric.length} đạt
              </span>
            </div>
            {renderRubricList(gate.self_check_rubric, 'std')}
          </section>
        </div>
      )}

      {/* Spaced Repetition Vault Rules + 30s Anti-Injury Checklist */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {vaultRules && (
          <section className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Archive
                  className="h-5 w-5"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-theme-primary">
                  Quy tắc Kho Bảo trì (Spaced Repetition Vault)
                </h2>
              </div>

              <div className="surface-muted space-y-2 rounded-2xl p-4 text-xs leading-relaxed">
                <div>
                  <strong className="text-theme-primary">Chu kỳ: </strong>
                  <span className="font-mono-tabular font-semibold text-theme-secondary">
                    {vaultRules.sequence}
                  </span>
                </div>
                <div>
                  <strong style={{ color: 'var(--status-success)' }}>Thăng hạng: </strong>
                  <span className="text-theme-secondary">{vaultRules.promote_rule}</span>
                </div>
                <div>
                  <strong style={{ color: 'var(--status-danger)' }}>Reset Ngày 1: </strong>
                  <span className="text-theme-secondary">{vaultRules.reset_rule}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveView('vault')}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-secondary)' }}
            >
              Mở Kho Bảo trì Vault
            </button>
          </section>
        )}

        <section className="surface-card space-y-3 rounded-2xl p-5">
          <h2 className="text-base font-bold text-theme-primary">
            Checklist Tư thế An toàn {gate.anti_injury_posture_checklist_30s.duration_seconds}s
          </h2>
          <p className="text-xs text-theme-muted">
            {gate.anti_injury_posture_checklist_30s.frequency}
          </p>
          <ul className="space-y-2">
            {gate.anti_injury_posture_checklist_30s.items.map((item, idx) => (
              <li key={idx} className="surface-muted rounded-xl p-3 text-xs">
                <div className="font-bold text-theme-primary">{item.body_part}</div>
                <p className="mt-0.5 leading-relaxed text-theme-secondary">{item.check}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
