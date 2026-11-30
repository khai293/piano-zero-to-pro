import { useEffect, useState, type ReactNode } from 'react';
import {
  Archive,
  Award,
  BookOpen,
  ClipboardCheck,
  Clock,
  Compass,
  GitBranch,
  Menu,
  Moon,
  Music2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { ALL_MODULES, getModuleById, getStageMetadata } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { AppView, BranchChoice, DailyPlanMinutes } from '../../types/curriculum';
import { ProgressRing } from './ProgressRing';

export interface AppShellProps {
  children: ReactNode;
}

interface NavItemConfig {
  id: AppView;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof Compass;
}

const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'today',
    label: 'Gia sư hôm nay',
    shortLabel: 'Hôm nay',
    description: 'Bài học 1:1 & mục tiêu mỗi ngày',
    icon: Sparkles,
  },
  {
    id: 'roadmap',
    label: 'Tổng quan & Lộ trình',
    shortLabel: 'Lộ trình',
    description: '6 Giai đoạn • 24 Học phần • 6 Cổng',
    icon: Compass,
  },
  {
    id: 'placement',
    label: 'Kiểm tra Xếp lớp',
    shortLabel: 'Xếp lớp',
    description: 'Định vị đầu vào 15 phút',
    icon: ClipboardCheck,
  },
  {
    id: 'vault',
    label: 'Kho Bảo trì Vault',
    shortLabel: 'Vault',
    description: 'Ôn tập ngắt quãng 1-3-7-14-30',
    icon: Archive,
  },
];

const DAILY_GOAL_OPTIONS: Array<{ minutes: DailyPlanMinutes; label: string }> = [
  { minutes: 30, label: '30p' },
  { minutes: 60, label: '60p' },
  { minutes: 90, label: '90p' },
];

const BRANCH_OPTIONS: Array<{ value: BranchChoice; label: string; shortLabel: string }> = [
  { value: 'BRANCH_A', label: 'Nhánh A: Cổ điển', shortLabel: 'Cổ điển' },
  { value: 'BRANCH_B', label: 'Nhánh B: Hiện đại & Jazz', shortLabel: 'Hiện đại & Jazz' },
];

export function AppShell({ children }: AppShellProps) {
  const {
    theme,
    toggleTheme,
    activeView,
    setActiveView,
    selectedModuleId,
    selectedGateId,
    openModule,
    openGate,
    dailyPlanMinutes,
    setDailyPlanMinutes,
    stage3Branch,
    setStage3Branch,
    completedModuleIds,
    completedGateIds,
    vaultItems,
    toolkitOpen,
    setToolkitOpen,
    learnerProfile,
    selectedLessonId,
  } = useAppStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeModule = getModuleById(selectedModuleId);
  const activeStage = activeModule ? getStageMetadata(activeModule.stage_id) : undefined;
  const completedModulesCount = completedModuleIds.length;
  const totalModulesCount = ALL_MODULES.length;
  const progressPercent = Math.round((completedModulesCount / totalModulesCount) * 100);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const handleOpenSelectedModule = () => {
    openModule(selectedModuleId);
    setMobileMenuOpen(false);
  };

  const handleOpenSelectedGate = () => {
    openGate(selectedGateId);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto p-4 sm:p-5">
      <div className="space-y-6">
        {/* Brand header */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNavigate('roadmap')}
            className="flex min-h-[44px] items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-85"
          >
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#ffffff',
              }}
            >
              <Music2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-bold leading-tight text-theme-primary">
                Piano Zero-to-Pro
              </p>
              <p className="text-xs text-theme-muted">Lộ trình Chuẩn Nhạc viện</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu điều hướng"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border lg:hidden"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Overall progress summary */}
        <div className="surface-muted flex items-center gap-3.5 rounded-2xl p-3.5">
          <ProgressRing
            percent={progressPercent}
            size={52}
            strokeWidth={5}
            label="Tiến độ hoàn thành học phần"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="truncate text-theme-primary">
                {learnerProfile.name ? `Chào ${learnerProfile.name}` : 'Tiến độ lộ trình'}
              </span>
              <span className="font-mono-tabular text-theme-secondary">
                {completedModulesCount}/{totalModulesCount}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-theme-muted">
              <span>Cổng đạt: {completedGateIds.length}/6</span>
              <span>Vault: {vaultItems.length} bài</span>
            </div>
          </div>
        </div>

        {/* Main navigation */}
        <nav aria-label="Điều hướng chính" className="space-y-1.5">
          <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-theme-muted">
            Không gian học tập
          </p>

          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all"
                style={{
                  backgroundColor: isActive ? 'var(--accent-primary-soft)' : 'transparent',
                  borderColor: isActive ? 'var(--accent-primary)' : 'transparent',
                  borderWidth: '1px',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-primary)',
                }}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{item.label}</div>
                  <div className="truncate text-[11px] text-theme-muted">{item.description}</div>
                </div>
              </button>
            );
          })}

          {/* Active Module quick nav */}
          <button
            type="button"
            onClick={handleOpenSelectedModule}
            aria-current={activeView === 'module' ? 'page' : undefined}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all"
            style={{
              backgroundColor:
                activeView === 'module' ? 'var(--accent-primary-soft)' : 'transparent',
              borderColor: activeView === 'module' ? 'var(--accent-primary)' : 'transparent',
              borderWidth: '1px',
              color: activeView === 'module' ? 'var(--accent-primary)' : 'var(--text-primary)',
            }}
          >
            <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span>Học phần hiện tại</span>
                <span
                  className="font-mono-tabular rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {selectedModuleId}
                </span>
              </div>
              <div className="truncate text-[11px] text-theme-muted">
                {activeStage ? `${activeStage.stageId} • ${activeModule?.title ?? ''}` : ''}
              </div>
            </div>
          </button>

          {/* Active Gate quick nav */}
          <button
            type="button"
            onClick={handleOpenSelectedGate}
            aria-current={activeView === 'gate' ? 'page' : undefined}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all"
            style={{
              backgroundColor: activeView === 'gate' ? 'var(--accent-primary-soft)' : 'transparent',
              borderColor: activeView === 'gate' ? 'var(--accent-primary)' : 'transparent',
              borderWidth: '1px',
              color: activeView === 'gate' ? 'var(--accent-primary)' : 'var(--text-primary)',
            }}
          >
            <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span>Cổng Kiểm Duyệt</span>
                <span
                  className="font-mono-tabular rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {selectedGateId}
                </span>
              </div>
              <div className="truncate text-[11px] text-theme-muted">
                Tiêu chuẩn vượt cấp & Rubric
              </div>
            </div>
          </button>

          {/* Practice Toolkit Drawer trigger */}
          <button
            type="button"
            onClick={() => {
              setToolkitOpen(!toolkitOpen);
              setMobileMenuOpen(false);
            }}
            aria-pressed={toolkitOpen}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all"
            style={{
              backgroundColor: toolkitOpen
                ? 'var(--accent-secondary-soft)'
                : 'var(--bg-surface-muted)',
              borderColor: toolkitOpen ? 'var(--accent-secondary)' : 'var(--border-subtle)',
              color: toolkitOpen ? 'var(--accent-secondary)' : 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                <span>Bộ công cụ Tập đàn</span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                  style={{
                    backgroundColor: toolkitOpen
                      ? 'var(--accent-secondary)'
                      : 'var(--border-strong)',
                    color: '#ffffff',
                  }}
                >
                  {toolkitOpen ? 'Đang mở' : 'Mở'}
                </span>
              </div>
              <div className="truncate text-[11px] text-theme-muted">
                Metronome • Piano • Nghỉ 10p
              </div>
            </div>
          </button>
        </nav>

        {/* Daily practice goal switcher */}
        <div className="surface-muted rounded-2xl p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-theme-primary">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Mục tiêu tập mỗi ngày</span>
          </div>
          <div
            className="grid grid-cols-3 gap-1.5"
            role="group"
            aria-label="Thời lượng tập mỗi ngày"
          >
            {DAILY_GOAL_OPTIONS.map((opt) => {
              const selected = dailyPlanMinutes === opt.minutes;
              return (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => setDailyPlanMinutes(opt.minutes)}
                  aria-pressed={selected}
                  className="min-h-[44px] rounded-xl px-2 text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: selected ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: selected ? '#ffffff' : 'var(--text-secondary)',
                    border: `1px solid ${selected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 3 Branch selector */}
        <div className="surface-muted rounded-2xl p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-theme-primary">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            <span>Phân nhánh Giai đoạn 3 (30%)</span>
          </div>
          <div
            className="grid grid-cols-1 gap-1.5"
            role="group"
            aria-label="Chọn nhánh Giai đoạn 3"
          >
            {BRANCH_OPTIONS.map((option) => {
              const selected = stage3Branch === option.value || stage3Branch === 'BOTH';
              const isExact = stage3Branch === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStage3Branch(option.value)}
                  aria-pressed={isExact}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: selected
                      ? 'var(--accent-secondary-soft)'
                      : 'var(--bg-surface)',
                    color: selected ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                    border: `1px solid ${
                      isExact ? 'var(--accent-secondary)' : 'var(--border-subtle)'
                    }`,
                  }}
                >
                  <span>{option.label}</span>
                  {isExact && <span className="text-[10px] font-bold uppercase">Đã chọn</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom theme toggle */}
      <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Giao diện Sáng (Ivory)' : 'Giao diện Tối (Concert)'}</span>
          </span>
          <span className="font-mono-tabular text-xs text-theme-muted">
            {theme === 'dark' ? 'DARK' : 'LIGHT'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex">
      {/* Desktop persistent sidebar */}
      <aside
        className="hidden w-80 shrink-0 border-r lg:sticky lg:top-0 lg:block lg:h-screen"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
        aria-label="Thanh điều hướng bên trái"
      >
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng di động"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            className="relative z-10 h-full w-80 max-w-[85vw] border-r shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Mở menu điều hướng"
                aria-expanded={mobileMenuOpen}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border lg:hidden"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-mono-tabular inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {activeView === 'gate' ? selectedGateId : (activeStage?.stageId ?? 'STAGE_0')}
                  </span>
                  <span className="truncate text-sm font-semibold text-theme-primary">
                    {activeView === 'today' && 'Gia sư hôm nay — Luyện tập 1:1'}
                    {activeView === 'onboarding' && 'Thiết lập Gia sư & Đàn Piano'}
                    {activeView === 'lesson' &&
                      `Bài học ${selectedLessonId ?? ''} (${selectedModuleId})`}
                    {activeView === 'roadmap' && 'Lộ trình Học Piano Toàn diện (Zero-to-Pro)'}
                    {activeView === 'placement' && 'Kiểm tra Xếp lớp Đầu vào (15 phút)'}
                    {activeView === 'vault' && 'Kho Bảo trì Tác phẩm (Spaced Repetition Vault)'}
                    {activeView === 'module' &&
                      `${selectedModuleId}: ${activeModule?.title ?? 'Chi tiết Học phần'}`}
                    {activeView === 'gate' && `Cổng Kiểm Duyệt ${selectedGateId}`}
                  </span>
                </div>
                <p className="hidden truncate text-xs text-theme-muted sm:block">
                  Mục tiêu: {dailyPlanMinutes} phút/ngày • Nhánh Stage 3:{' '}
                  {stage3Branch === 'BRANCH_A'
                    ? 'Cổ điển (Nhánh A)'
                    : stage3Branch === 'BRANCH_B'
                      ? 'Hiện đại & Jazz (Nhánh B)'
                      : 'Cả hai nhánh'}
                </p>
              </div>
            </div>

            {/* Quick top actions */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setToolkitOpen(!toolkitOpen)}
                aria-pressed={toolkitOpen}
                aria-label="Bật hoặc tắt Bộ công cụ Tập đàn"
                className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all sm:text-sm"
                style={{
                  backgroundColor: toolkitOpen
                    ? 'var(--accent-secondary-soft)'
                    : 'var(--bg-surface)',
                  borderColor: toolkitOpen ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                  color: toolkitOpen ? 'var(--accent-secondary)' : 'var(--text-primary)',
                }}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Bộ công cụ</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-36 sm:px-6 sm:pt-8 sm:pb-36">
          {children}
        </main>
      </div>
    </div>
  );
}
