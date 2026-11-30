import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Headphones,
  Music2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ALL_MODULES, getModuleById, getStageMetadata } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { ModuleId } from '../../types/curriculum';
import type { ModuleLessonFile } from '../../types/lesson';
import { ModuleLessonList } from '../tutor/ModuleLessonList';
import { ModuleGateTab } from './ModuleGateTab';
import { ModuleOverviewTab } from './ModuleOverviewTab';
import { ModuleRepertoireTab } from './ModuleRepertoireTab';
import { ModuleScheduleTab } from './ModuleScheduleTab';
import { ModuleTheoryEarTab } from './ModuleTheoryEarTab';

export type ModuleWorkspaceTabId =
  'tutor' | 'overview' | 'theory' | 'repertoire' | 'schedule' | 'gate';

export interface ModuleWorkspaceProps {
  moduleId?: ModuleId;
  lessonFile?: ModuleLessonFile;
  getLessonsForModule?: (moduleId: ModuleId) => ModuleLessonFile | undefined;
}

const TABS: Array<{ id: ModuleWorkspaceTabId; label: string; icon: typeof BookOpen }> = [
  { id: 'tutor', label: 'Học cùng gia sư', icon: Sparkles },
  { id: 'overview', label: 'Tổng quan & Cơ học', icon: ShieldCheck },
  { id: 'theory', label: 'Nhạc lý & Cảm âm', icon: Headphones },
  { id: 'repertoire', label: 'Mổ xẻ Tác phẩm', icon: Music2 },
  { id: 'schedule', label: 'Lịch tập Thực chiến', icon: Calendar },
  { id: 'gate', label: 'Tự chấm (GATE)', icon: Award },
];

export function ModuleWorkspace({
  moduleId,
  lessonFile,
  getLessonsForModule,
}: ModuleWorkspaceProps) {
  const {
    selectedModuleId,
    completedModuleIds,
    toggleModuleCompleted,
    openModule,
    openGate,
    setActiveView,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<ModuleWorkspaceTabId>('tutor');

  const resolvedId = moduleId ?? selectedModuleId;
  const mod = getModuleById(resolvedId) ?? ALL_MODULES[0];
  const resolvedLessonFile = lessonFile ?? getLessonsForModule?.(mod.module_id);
  const stageMeta = getStageMetadata(mod.stage_id);
  const isCompleted = completedModuleIds.includes(mod.module_id);

  const currentIdx = ALL_MODULES.findIndex((item) => item.module_id === mod.module_id);
  const prevModule = currentIdx > 0 ? ALL_MODULES[currentIdx - 1] : undefined;
  const nextModule =
    currentIdx >= 0 && currentIdx < ALL_MODULES.length - 1
      ? ALL_MODULES[currentIdx + 1]
      : undefined;

  const pillars = [
    { key: 'TECH', pct: mod.pillar_weights.tech, color: '#8a5a2b' },
    { key: 'READ', pct: mod.pillar_weights.read, color: '#2c5f63' },
    { key: 'THEORY', pct: mod.pillar_weights.theory, color: '#6d597a' },
    { key: 'EAR', pct: mod.pillar_weights.ear, color: '#b56576' },
    { key: 'REP', pct: mod.pillar_weights.rep, color: '#2a6f4e' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Prev/Next controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveView('roadmap')}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại Lộ trình</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {prevModule && (
            <button
              type="button"
              onClick={() => openModule(prevModule.module_id)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{prevModule.module_id}</span>
            </button>
          )}
          {nextModule && (
            <button
              type="button"
              onClick={() => openModule(nextModule.module_id)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>{nextModule.module_id}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Module Header */}
      <header className="surface-card space-y-5 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {mod.module_id}
              </span>
              <span
                className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {mod.stage_id}
              </span>
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-secondary-soft)',
                  color: 'var(--accent-secondary)',
                }}
              >
                ABRSM {mod.abrsm_equivalent}
              </span>
              <span className="surface-muted inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-theme-secondary">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {mod.estimated_weeks} tuần
              </span>
              <span
                className="font-mono-tabular inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-success-soft)',
                  color: 'var(--status-success)',
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {mod.qa_audit.status} {mod.qa_audit.score}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-theme-primary sm:text-3xl">
              {mod.title}
            </h1>

            {/* Canonical Sources */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-semibold text-theme-muted">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Giáo trình chuẩn:
              </span>
              {mod.canonical_sources.map((src, idx) => (
                <span
                  key={`${src.book_title}-${idx}`}
                  className="surface-muted rounded-lg px-2.5 py-1 text-xs text-theme-secondary"
                >
                  <strong className="text-theme-primary">{src.book_title}</strong> ({src.section})
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <button
              type="button"
              onClick={() => toggleModuleCompleted(mod.module_id)}
              aria-pressed={isCompleted}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all"
              style={{
                backgroundColor: isCompleted ? 'var(--status-success)' : 'var(--bg-surface-muted)',
                borderColor: isCompleted ? 'var(--status-success)' : 'var(--border-strong)',
                color: isCompleted ? '#ffffff' : 'var(--text-primary)',
              }}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isCompleted ? 'Đã hoàn thành Module' : 'Hoàn thành Module'}</span>
            </button>

            {stageMeta && (
              <button
                type="button"
                onClick={() => openGate(stageMeta.gateId)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>{stageMeta.gateId}</span>
              </button>
            )}
          </div>
        </div>

        {/* Pillar Weights Visual Bar */}
        <div className="surface-muted space-y-2 rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-theme-primary">Phân bổ tỷ trọng 5 Trụ cột</span>
            <div className="flex flex-wrap gap-3">
              {pillars.map((p) => (
                <span key={p.key} className="inline-flex items-center gap-1.5 text-theme-secondary">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  />
                  <span className="font-mono-tabular font-semibold">
                    {p.key} {p.pct}%
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div
            className="flex h-3 w-full overflow-hidden rounded-full"
            aria-label="Thanh tỷ trọng 5 trụ cột"
          >
            {pillars.map((p) => (
              <div
                key={p.key}
                style={{ width: `${p.pct}%`, backgroundColor: p.color }}
                title={`${p.key}: ${p.pct}%`}
              />
            ))}
          </div>
        </div>

        {/* 6 Tabs Navigation (Tutor 1:1 first + 5 curriculum tabs) */}
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Các mục học tập trong Học phần"
          onKeyDown={(event) => {
            const currentTabIndex = TABS.findIndex((t) => t.id === activeTab);
            if (event.key === 'ArrowRight') {
              event.preventDefault();
              setActiveTab(TABS[(currentTabIndex + 1) % TABS.length].id);
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              setActiveTab(TABS[(currentTabIndex - 1 + TABS.length) % TABS.length].id);
            }
          }}
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`tabpanel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Active Tab Panel */}
      <div id={`tabpanel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'tutor' && (
          <ModuleLessonList moduleId={mod.module_id} lessonFile={resolvedLessonFile} />
        )}
        {activeTab === 'overview' && <ModuleOverviewTab module={mod} />}
        {activeTab === 'theory' && <ModuleTheoryEarTab module={mod} />}
        {activeTab === 'repertoire' && <ModuleRepertoireTab module={mod} />}
        {activeTab === 'schedule' && <ModuleScheduleTab module={mod} />}
        {activeTab === 'gate' && <ModuleGateTab module={mod} />}
      </div>
    </div>
  );
}
