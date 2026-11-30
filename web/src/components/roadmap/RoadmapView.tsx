import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  ALL_MODULES,
  MASTER_TRACKER,
  STAGES_METADATA,
  getGateById,
  getModulesByStage,
} from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule, StageId } from '../../types/curriculum';
import type { IllustrationId } from '../../types/lesson';
import { ProgressRing } from '../layout/ProgressRing';
import { Illustration } from '../visuals/Illustration';

const STAGE_ILLUSTRATION_MAP: Record<StageId, IllustrationId> = {
  STAGE_0: 'stage-0',
  STAGE_1: 'stage-1',
  STAGE_2: 'stage-2',
  STAGE_3: 'stage-3',
  STAGE_4: 'stage-4',
  STAGE_5: 'stage-5',
};

export interface RoadmapViewProps {
  onOpenModule?: (moduleId: CurriculumModule['module_id']) => void;
}

export function RoadmapView({ onOpenModule }: RoadmapViewProps) {
  const {
    completedModuleIds,
    completedGateIds,
    toggleModuleCompleted,
    openModule,
    openGate,
    setActiveView,
    selectedModuleId,
    stage3Branch,
    setStage3Branch,
    placementResult,
  } = useAppStore();

  const [stageFilter, setStageFilter] = useState<StageId | 'ALL'>('ALL');

  const completedModulesCount = completedModuleIds.length;
  const totalModulesCount = ALL_MODULES.length;
  const completedGatesCount = completedGateIds.length;
  const totalWeeksSum = ALL_MODULES.reduce((acc, mod) => acc + mod.estimated_weeks, 0);

  const visibleStages =
    stageFilter === 'ALL'
      ? STAGES_METADATA
      : STAGES_METADATA.filter((stage) => stage.stageId === stageFilter);

  const handleOpenModule = (moduleId: CurriculumModule['module_id']) => {
    if (onOpenModule) {
      onOpenModule(moduleId);
    } else {
      openModule(moduleId);
    }
  };

  const renderModuleCard = (mod: CurriculumModule, branchAccent?: 'A' | 'B') => {
    const isCompleted = completedModuleIds.includes(mod.module_id);
    const isSelected = selectedModuleId === mod.module_id;
    const isRecommended = placementResult?.recommendedModuleId === mod.module_id;
    const isActiveBranch =
      !branchAccent ||
      stage3Branch === 'BOTH' ||
      (branchAccent === 'A' && stage3Branch === 'BRANCH_A') ||
      (branchAccent === 'B' && stage3Branch === 'BRANCH_B');

    return (
      <article
        key={mod.module_id}
        className="surface-card surface-card-interactive flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5"
        style={{
          borderColor: isSelected
            ? 'var(--accent-primary)'
            : isCompleted
              ? 'var(--status-success)'
              : 'var(--border-subtle)',
          opacity: isActiveBranch ? 1 : 0.68,
        }}
      >
        <div className="space-y-3">
          {/* Top badges */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor:
                    branchAccent === 'A'
                      ? 'var(--accent-primary-soft)'
                      : branchAccent === 'B'
                        ? 'var(--accent-secondary-soft)'
                        : 'var(--bg-surface-muted)',
                  color:
                    branchAccent === 'A'
                      ? 'var(--accent-primary)'
                      : branchAccent === 'B'
                        ? 'var(--accent-secondary)'
                        : 'var(--text-primary)',
                }}
              >
                {mod.module_id}
              </span>

              <span
                className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                {mod.abrsm_equivalent}
              </span>

              {mod.branch && (
                <span
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor:
                      branchAccent === 'B'
                        ? 'var(--accent-secondary-soft)'
                        : 'var(--accent-primary-soft)',
                    color:
                      branchAccent === 'B' ? 'var(--accent-secondary)' : 'var(--accent-primary)',
                  }}
                >
                  {mod.module_id === 'M14A'
                    ? 'Nhánh A: Cổ điển (30%)'
                    : mod.module_id === 'M14B'
                      ? 'Nhánh B: Hiện đại/Jazz (30%)'
                      : 'Lõi chung (70%)'}
                </span>
              )}

              {isRecommended && (
                <span
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--status-warning-soft)',
                    color: 'var(--status-warning)',
                  }}
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Đề xuất xếp lớp
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleModuleCompleted(mod.module_id)}
              aria-pressed={isCompleted}
              aria-label={
                isCompleted
                  ? `Bỏ đánh dấu hoàn thành ${mod.module_id}`
                  : `Đánh dấu hoàn thành ${mod.module_id}`
              }
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors"
              style={{
                backgroundColor: isCompleted ? 'var(--status-success-soft)' : 'var(--bg-surface)',
                borderColor: isCompleted ? 'var(--status-success)' : 'var(--border-subtle)',
                color: isCompleted ? 'var(--status-success)' : 'var(--text-muted)',
              }}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Circle className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Title & metadata */}
          <div>
            <h3 className="text-base font-bold leading-snug text-theme-primary">{mod.title}</h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-theme-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ước lượng {mod.estimated_weeks} tuần</span>
              <span>•</span>
              <span>{mod.repertoire_breakdown.length} tác phẩm phân tích</span>
            </p>
          </div>

          {/* Pillar weights mini visual bar */}
          <div className="space-y-1">
            <div
              className="flex h-2 w-full overflow-hidden rounded-full"
              aria-label={`Tỷ trọng trụ cột: Kỹ thuật ${mod.pillar_weights.tech}%, Đọc nhạc ${mod.pillar_weights.read}%, Nhạc lý ${mod.pillar_weights.theory}%, Cảm âm ${mod.pillar_weights.ear}%, Tác phẩm ${mod.pillar_weights.rep}%`}
            >
              <div
                style={{ width: `${mod.pillar_weights.tech}%`, backgroundColor: '#8a5a2b' }}
                title={`TECH ${mod.pillar_weights.tech}%`}
              />
              <div
                style={{ width: `${mod.pillar_weights.read}%`, backgroundColor: '#2c5f63' }}
                title={`READ ${mod.pillar_weights.read}%`}
              />
              <div
                style={{ width: `${mod.pillar_weights.theory}%`, backgroundColor: '#6d597a' }}
                title={`THEORY ${mod.pillar_weights.theory}%`}
              />
              <div
                style={{ width: `${mod.pillar_weights.ear}%`, backgroundColor: '#b56576' }}
                title={`EAR ${mod.pillar_weights.ear}%`}
              />
              <div
                style={{ width: `${mod.pillar_weights.rep}%`, backgroundColor: '#2a6f4e' }}
                title={`REP ${mod.pillar_weights.rep}%`}
              />
            </div>
            <p className="font-mono-tabular text-[10px] text-theme-muted">
              T:{mod.pillar_weights.tech}% R:{mod.pillar_weights.read}% Th:
              {mod.pillar_weights.theory}% E:{mod.pillar_weights.ear}% Rep:{mod.pillar_weights.rep}%
            </p>
          </div>
        </div>

        {/* Action footer */}
        <button
          type="button"
          onClick={() => handleOpenModule(mod.module_id)}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors"
          style={{
            backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-surface-muted)',
            color: isSelected ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <span>{isSelected ? 'Đang mở Học phần' : 'Mở Học phần'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </article>
    );
  };

  return (
    <div className="space-y-8">
      {/* Hero / Overall Stats Banner */}
      <section className="surface-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Chương trình Đào tạo Piano Toàn diện
            </span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-theme-primary sm:text-4xl">
              {MASTER_TRACKER.title}
            </h1>
            <p className="text-sm leading-relaxed text-theme-secondary">
              {MASTER_TRACKER.note_on_branching}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[440px]">
            <div className="surface-muted flex items-center gap-3 rounded-2xl p-3.5">
              <ProgressRing
                percent={(completedModulesCount / totalModulesCount) * 100}
                size={48}
                strokeWidth={5}
                label="Tiến độ học phần"
              />
              <div>
                <div className="text-xs text-theme-muted">Học phần</div>
                <div className="font-mono-tabular text-lg font-bold text-theme-primary">
                  {completedModulesCount}/{totalModulesCount}
                </div>
              </div>
            </div>
            <div className="surface-muted rounded-2xl p-3.5">
              <div className="text-xs text-theme-muted">Cổng Kiểm Duyệt</div>
              <div className="font-mono-tabular mt-1 text-2xl font-bold text-theme-primary">
                {completedGatesCount}/6
              </div>
              <div className="text-[11px] text-theme-secondary">GATE_0 → GATE_5</div>
            </div>
            <div className="surface-muted col-span-2 rounded-2xl p-3.5 sm:col-span-1">
              <div className="text-xs text-theme-muted">Tổng thời lượng</div>
              <div className="font-mono-tabular mt-1 text-2xl font-bold text-theme-primary">
                {totalWeeksSum}w
              </div>
              <div className="text-[11px] text-theme-secondary">Chuẩn 5 trụ cột</div>
            </div>
          </div>
        </div>

        {/* Placement Test Callout */}
        <div
          className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--accent-secondary-soft)',
                color: 'var(--accent-secondary)',
              }}
            >
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              {placementResult ? (
                <>
                  <p className="text-sm font-bold text-theme-primary">
                    Kết quả Xếp lớp: Bắt đầu tại {placementResult.recommendedModuleId} (
                    {placementResult.recommendedStage})
                  </p>
                  <p className="text-xs text-theme-secondary">
                    Test 1: {placementResult.test1Correct}/20 đúng (
                    {placementResult.test1AvgSeconds.toFixed(1)}s/nốt) • Đạt tới Test{' '}
                    {placementResult.highestTestPassed}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-theme-primary">
                    Chưa chắc nên bắt đầu từ Module nào?
                  </p>
                  <p className="text-xs text-theme-secondary">
                    Làm bài Kiểm tra Xếp lớp 15 phút (Test 1–5) để định vị chính xác điểm xuất phát
                    M01–M16.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {placementResult && (
              <button
                type="button"
                onClick={() => handleOpenModule(placementResult.recommendedModuleId)}
                className="min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Vào {placementResult.recommendedModuleId} ngay
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('placement')}
              className="min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {placementResult ? 'Làm lại Kiểm tra Xếp lớp' : 'Làm Kiểm tra Xếp lớp (15p)'}
            </button>
          </div>
        </div>
      </section>

      {/* Stage Filter Pills */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Lọc theo Giai đoạn"
      >
        <button
          type="button"
          onClick={() => setStageFilter('ALL')}
          aria-pressed={stageFilter === 'ALL'}
          className="min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-all"
          style={{
            backgroundColor: stageFilter === 'ALL' ? 'var(--accent-primary)' : 'var(--bg-surface)',
            borderColor: stageFilter === 'ALL' ? 'var(--accent-primary)' : 'var(--border-subtle)',
            color: stageFilter === 'ALL' ? '#ffffff' : 'var(--text-secondary)',
          }}
        >
          Tất cả 6 Giai đoạn
        </button>
        {STAGES_METADATA.map((stage) => {
          const isSelected = stageFilter === stage.stageId;
          return (
            <button
              key={stage.stageId}
              type="button"
              onClick={() => setStageFilter(stage.stageId)}
              aria-pressed={isSelected}
              className="min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-all"
              style={{
                backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-surface)',
                borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                color: isSelected ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {stage.stageId} ({stage.abrsmEquivalent})
            </button>
          );
        })}
      </div>

      {/* 6 Stages Map */}
      <div className="space-y-10">
        {visibleStages.map((stage) => {
          const stageModules = getModulesByStage(stage.stageId);
          const gate = getGateById(stage.gateId);
          const stageCompletedCount = stageModules.filter((m) =>
            completedModuleIds.includes(m.module_id),
          ).length;
          const gatePassed = gate ? completedGateIds.includes(gate.gate_id) : false;

          const isStage3 = stage.stageId === 'STAGE_3';
          const m12 = stageModules.find((m) => m.module_id === 'M12');
          const m13 = stageModules.find((m) => m.module_id === 'M13');
          const m14a = stageModules.find((m) => m.module_id === 'M14A');
          const m14b = stageModules.find((m) => m.module_id === 'M14B');
          const m15 = stageModules.find((m) => m.module_id === 'M15');

          return (
            <section
              key={stage.stageId}
              aria-labelledby={`stage-heading-${stage.stageId}`}
              className="space-y-4"
            >
              {/* Stage header cover */}
              <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Illustration
                    id={STAGE_ILLUSTRATION_MAP[stage.stageId]}
                    size="sm"
                    alt={stage.label}
                    className="shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--accent-primary-soft)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        {stage.stageId}
                      </span>
                      <span
                        className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-secondary-soft)',
                          color: 'var(--accent-secondary)',
                        }}
                      >
                        ABRSM {stage.abrsmEquivalent}
                      </span>
                      <span className="text-xs text-theme-muted">
                        ~{stage.estimatedWeeksTotal} tuần
                      </span>
                    </div>
                    <h2
                      id={`stage-heading-${stage.stageId}`}
                      className="font-display mt-2 text-2xl font-bold text-theme-primary"
                    >
                      {stage.label}
                    </h2>
                    <p className="text-sm text-theme-secondary">{stage.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <ProgressRing
                    percent={
                      stageModules.length > 0
                        ? (stageCompletedCount / stageModules.length) * 100
                        : 0
                    }
                    size={48}
                    strokeWidth={4.5}
                    label={`Tiến độ ${stage.stageId}`}
                  />
                  <div className="text-xs font-semibold text-theme-secondary">
                    <div>Hoàn thành</div>
                    <div className="font-mono-tabular text-sm font-bold text-theme-primary">
                      {stageCompletedCount}/{stageModules.length} học phần
                    </div>
                  </div>
                </div>
              </div>

              {/* Modules grid (special branching fork for STAGE_3) */}
              {isStage3 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {m12 && renderModuleCard(m12)}
                    {m13 && renderModuleCard(m13)}
                  </div>

                  {/* Branching Fork Container */}
                  <div
                    className="rounded-3xl border p-4 sm:p-5"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-2">
                        <GitBranch
                          className="h-5 w-5"
                          style={{ color: 'var(--accent-secondary)' }}
                          aria-hidden="true"
                        />
                        <div>
                          <h3 className="text-sm font-bold text-theme-primary">
                            Phân nhánh 70/30 tại M14 — Chọn hướng chuyên sâu
                          </h3>
                          <p className="text-xs text-theme-secondary">
                            70% Lõi chung (M12, M13, M15) + 30% Nhánh tự chọn (M14A hoặc M14B)
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setStage3Branch('BRANCH_A')}
                          aria-pressed={stage3Branch === 'BRANCH_A'}
                          className="min-h-[44px] rounded-xl border px-3 text-xs font-semibold"
                          style={{
                            backgroundColor:
                              stage3Branch === 'BRANCH_A'
                                ? 'var(--accent-primary)'
                                : 'var(--bg-surface)',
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
                          className="min-h-[44px] rounded-xl border px-3 text-xs font-semibold"
                          style={{
                            backgroundColor:
                              stage3Branch === 'BRANCH_B'
                                ? 'var(--accent-secondary)'
                                : 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: stage3Branch === 'BRANCH_B' ? '#ffffff' : 'var(--text-primary)',
                          }}
                        >
                          Nhánh B: Hiện đại & Jazz
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {m14a && renderModuleCard(m14a, 'A')}
                      {m14b && renderModuleCard(m14b, 'B')}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">{m15 && renderModuleCard(m15)}</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {stageModules.map((mod) => renderModuleCard(mod))}
                </div>
              )}

              {/* Stage Mastery Gate Card */}
              {gate && (
                <div
                  className="flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:p-5"
                  style={{
                    backgroundColor: gatePassed
                      ? 'var(--status-success-soft)'
                      : 'var(--bg-surface)',
                    borderColor: gatePassed ? 'var(--status-success)' : 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: gatePassed
                          ? 'var(--status-success)'
                          : 'var(--accent-primary-soft)',
                        color: gatePassed ? '#ffffff' : 'var(--accent-primary)',
                      }}
                    >
                      <Award className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                          {gate.gate_id}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: gatePassed
                              ? 'var(--status-success)'
                              : 'var(--bg-surface-muted)',
                            color: gatePassed ? '#ffffff' : 'var(--text-secondary)',
                          }}
                        >
                          {gatePassed ? 'ĐÃ ĐẠT CỔNG' : 'Chưa nghiệm thu'}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-theme-primary">{gate.title}</h3>
                      <p className="line-clamp-2 text-xs text-theme-secondary">
                        {gate.passing_rule}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openGate(gate.gate_id)}
                    className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: gatePassed
                        ? 'var(--status-success)'
                        : 'var(--accent-primary)',
                    }}
                  >
                    <span>Mở {gate.gate_id}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
