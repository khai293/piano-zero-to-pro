import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  Filter,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MASTER_TRACKER } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { ModuleId, VaultIntervalDay, VaultPieceEntry } from '../../types/curriculum';
import { VAULT_INTERVAL_SEQUENCE, getTodayIsoDate } from '../../utils/vault';

type VaultFilterMode = 'ALL' | 'DUE' | 'UPCOMING' | 'RESET' | 'MASTERED';

function parseFirstBpm(targetBpm: string): number | null {
  const match = targetBpm.match(/\d{2,3}/);
  if (!match) {
    return null;
  }
  const value = Number.parseInt(match[0], 10);
  if (value >= 40 && value <= 220) {
    return value;
  }
  return null;
}

function getStatusBadge(
  entry: VaultPieceEntry,
  today: string,
): {
  label: string;
  bg: string;
  color: string;
} {
  if (entry.status === 'MASTERED_30_DAY') {
    return {
      label: 'Đạt chuẩn 30 ngày',
      bg: 'var(--status-success-soft)',
      color: 'var(--status-success)',
    };
  }
  if (entry.status === 'RESET_CHUNK_REPAIR') {
    return {
      label: 'Reset Ngày 1 • Sửa cụm vấp',
      bg: 'var(--status-danger-soft)',
      color: 'var(--status-danger)',
    };
  }
  if (entry.nextReviewDate <= today) {
    return {
      label: 'Đến hạn ôn hôm nay',
      bg: 'var(--status-warning-soft)',
      color: 'var(--status-warning)',
    };
  }
  return {
    label: `Đang chu kỳ • Hẹn ${entry.nextReviewDate}`,
    bg: 'var(--accent-secondary-soft)',
    color: 'var(--accent-secondary)',
  };
}

/**
 * Spaced Repetition Repertoire Vault implementing the Day 1 -> 3 -> 7 -> 14 -> 30 cycle,
 * promotion/reset rules, custom piece entry, and the 21 milestone vault pieces catalog.
 */
export function SpacedRepetitionVaultView() {
  const {
    vaultItems,
    activateMilestoneVaultPiece,
    addCustomVaultPiece,
    recordVaultReview,
    promoteVaultItem,
    resetVaultItem,
    removeVaultItem,
    openModule,
    launchMetronomeAtBpm,
  } = useAppStore();

  const today = getTodayIsoDate();
  const [filterMode, setFilterMode] = useState<VaultFilterMode>('ALL');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customModuleId, setCustomModuleId] = useState<ModuleId>('M01');
  const [customBpm, setCustomBpm] = useState<string>('72-80 BPM');

  // Optional fine-grained evaluation input per item
  const [evalDrafts, setEvalDrafts] = useState<
    Record<string, { minorErrors: number; stumblingSpots: number }>
  >({});

  const engineRules = MASTER_TRACKER.spaced_repetition_engine_part_5B;
  const activatedMilestoneIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of vaultItems) {
      if (item.vaultId) {
        set.add(item.vaultId);
      }
    }
    return set;
  }, [vaultItems]);

  const counts = useMemo(() => {
    let due = 0;
    let upcoming = 0;
    let reset = 0;
    let mastered = 0;
    for (const item of vaultItems) {
      if (item.status === 'MASTERED_30_DAY') {
        mastered += 1;
      } else if (item.status === 'RESET_CHUNK_REPAIR') {
        reset += 1;
        if (item.nextReviewDate <= today) {
          due += 1;
        }
      } else if (item.nextReviewDate <= today) {
        due += 1;
      } else {
        upcoming += 1;
      }
    }
    return { all: vaultItems.length, due, upcoming, reset, mastered };
  }, [today, vaultItems]);

  const filteredItems = useMemo(() => {
    return vaultItems.filter((item) => {
      switch (filterMode) {
        case 'DUE':
          return item.status !== 'MASTERED_30_DAY' && item.nextReviewDate <= today;
        case 'UPCOMING':
          return item.status === 'ACTIVE_CYCLE' && item.nextReviewDate > today;
        case 'RESET':
          return item.status === 'RESET_CHUNK_REPAIR';
        case 'MASTERED':
          return item.status === 'MASTERED_30_DAY';
        default:
          return true;
      }
    });
  }, [filterMode, today, vaultItems]);

  const handleAddCustom = (event: FormEvent) => {
    event.preventDefault();
    if (!customTitle.trim()) {
      return;
    }
    addCustomVaultPiece({
      pieceTitle: customTitle,
      moduleId: customModuleId,
      targetBpm: customBpm,
    });
    setCustomTitle('');
  };

  const getDraft = (itemId: string) => evalDrafts[itemId] ?? { minorErrors: 0, stumblingSpots: 0 };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Spaced Repetition Rules */}
      <header className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex items-center gap-2">
              <Archive className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Phần 5B • Kho Bảo trì Tác phẩm
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Spaced Repetition Vault ({engineRules.cycle_formula})
            </h1>
            <p className="text-theme-secondary text-base leading-relaxed">
              Ôn lại các tác phẩm đã vượt qua Cổng kiểm duyệt theo chu kỳ giãn cách để giữ phản xạ
              biểu diễn lâu dài và sửa triệt để các điểm vấp bằng Reverse Chunking.
            </p>
          </div>
        </div>

        {/* Visual Cycle Timeline */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {VAULT_INTERVAL_SEQUENCE.map((day, idx) => (
            <div key={day} className="flex items-center gap-2">
              <span
                className="font-mono-tabular rounded-xl border px-3.5 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                Ngày {day}
              </span>
              {idx < VAULT_INTERVAL_SEQUENCE.length - 1 && (
                <span className="text-theme-muted text-xs font-bold">→</span>
              )}
            </div>
          ))}
        </div>

        {/* Promotion & Reset Rule Cards */}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div
            className="rounded-2xl border p-4 text-xs"
            style={{
              backgroundColor: 'var(--status-success-soft)',
              borderColor: 'var(--status-success)',
            }}
          >
            <div className="mb-1 text-sm font-bold" style={{ color: 'var(--status-success)' }}>
              Luật Thăng hạng: {engineRules.promotion_rule.condition}
            </div>
            <p className="text-theme-secondary leading-relaxed">
              {engineRules.promotion_rule.action}
            </p>
          </div>
          <div className="callout-safety rounded-2xl p-4 text-xs">
            <div className="mb-1 text-sm font-bold" style={{ color: 'var(--status-danger)' }}>
              Luật Đặt lại (Reset): {engineRules.reset_rule.condition}
            </div>
            <p className="text-theme-secondary leading-relaxed">{engineRules.reset_rule.action}</p>
          </div>
        </div>
      </header>

      {/* Filter Bar & Custom Piece Creator */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface-card flex flex-wrap items-center gap-2 rounded-2xl p-4 lg:col-span-2">
          <div className="text-theme-muted mr-1 flex items-center gap-1.5 text-xs font-bold">
            <Filter className="h-3.5 w-3.5" />
            <span>Lọc:</span>
          </div>
          {(
            [
              { id: 'ALL', label: `Tất cả (${counts.all})` },
              { id: 'DUE', label: `Đến hạn hôm nay (${counts.due})` },
              { id: 'UPCOMING', label: `Sắp tới (${counts.upcoming})` },
              { id: 'RESET', label: `Cần sửa cụm (${counts.reset})` },
              { id: 'MASTERED', label: `Chuẩn 30 ngày (${counts.mastered})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className="min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
              style={
                filterMode === tab.id
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddCustom} className="surface-card space-y-2.5 rounded-2xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Plus className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            <span>Thêm Tác phẩm Tự chọn vào Kho</span>
          </div>
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Tên tác phẩm (VD: Für Elise — Đoạn A)"
            className="surface-muted min-h-[40px] w-full rounded-xl px-3 py-2 text-xs"
            aria-label="Tên tác phẩm mới"
          />
          <div className="flex gap-2">
            <select
              value={customModuleId}
              onChange={(e) => setCustomModuleId(e.target.value as ModuleId)}
              className="surface-muted min-h-[40px] rounded-xl px-2.5 py-2 text-xs"
              aria-label="Module liên kết"
            >
              {MASTER_TRACKER.canonical_24_module_catalog.map((m) => (
                <option key={m.module_id} value={m.module_id}>
                  {m.module_id}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={customBpm}
              onChange={(e) => setCustomBpm(e.target.value)}
              placeholder="BPM mục tiêu"
              className="surface-muted min-h-[40px] flex-1 rounded-xl px-3 py-2 text-xs"
              aria-label="BPM mục tiêu"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Thêm
            </button>
          </div>
        </form>
      </section>

      {/* Active Vault Items */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">
          Danh sách Tác phẩm Đang theo dõi ({filteredItems.length})
        </h2>
        {filteredItems.length === 0 ? (
          <div className="surface-card text-theme-muted rounded-2xl p-8 text-center text-sm">
            Không có tác phẩm nào trong bộ lọc này. Hãy chọn bộ lọc khác hoặc kích hoạt tác phẩm cột
            mốc bên dưới.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredItems.map((item) => {
              const badge = getStatusBadge(item, today);
              const parsedBpm = parseFirstBpm(item.targetBpm);
              const draft = getDraft(item.id);

              return (
                <article
                  key={item.id}
                  className="surface-card surface-card-interactive flex flex-col justify-between space-y-4 rounded-3xl p-6"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModule(item.moduleId as ModuleId)}
                          className="font-mono-tabular min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-bold underline"
                          style={{
                            backgroundColor: 'var(--accent-primary-soft)',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          {item.moduleId}
                        </button>
                        <span
                          className="rounded-full px-3 py-1 text-[11px] font-bold"
                          style={{ backgroundColor: badge.bg, color: badge.color }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVaultItem(item.id)}
                        className="text-theme-muted touch-target flex items-center justify-center rounded-xl p-2 hover:text-rose-600"
                        aria-label={`Xóa ${item.pieceTitle}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <h3 className="text-base font-bold leading-snug">{item.pieceTitle}</h3>

                    <div className="text-theme-muted flex flex-wrap items-center gap-3 text-xs">
                      <span className="font-mono-tabular flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Ôn kế tiếp: <strong>{item.nextReviewDate}</strong>
                      </span>
                      <span className="font-mono-tabular">BPM: {item.targetBpm}</span>
                      <span className="font-mono-tabular">Số lần reset: {item.resetCount}</span>
                      {parsedBpm !== null && (
                        <button
                          type="button"
                          onClick={() => launchMetronomeAtBpm(parsedBpm)}
                          className="surface-muted inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                        >
                          <Play className="h-3 w-3" />
                          <span>{parsedBpm} BPM</span>
                        </button>
                      )}
                    </div>

                    {/* Interval progression pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {VAULT_INTERVAL_SEQUENCE.map((day: VaultIntervalDay) => {
                        const reached =
                          item.status === 'MASTERED_30_DAY' || item.currentIntervalDay >= day;
                        const isCurrent = item.currentIntervalDay === day;
                        return (
                          <span
                            key={day}
                            className="font-mono-tabular rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                            style={
                              isCurrent
                                ? {
                                    backgroundColor: 'var(--accent-primary)',
                                    borderColor: 'var(--accent-primary)',
                                    color: '#ffffff',
                                  }
                                : reached
                                  ? {
                                      backgroundColor: 'var(--status-success-soft)',
                                      borderColor: 'var(--status-success)',
                                      color: 'var(--status-success)',
                                    }
                                  : {
                                      backgroundColor: 'var(--bg-surface-muted)',
                                      borderColor: 'var(--border-subtle)',
                                      color: 'var(--text-muted)',
                                    }
                            }
                          >
                            N{day}
                          </span>
                        );
                      })}
                    </div>

                    {/* Chunk-drill reminder */}
                    {item.status === 'RESET_CHUNK_REPAIR' && (
                      <div
                        className="callout-safety flex items-start gap-2 rounded-2xl p-3.5 text-xs"
                        style={{ color: 'var(--status-danger)' }}
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          <strong>Nhắc sửa cụm vấp:</strong> CHỈ tập lại các cụm vừa vấp bằng Luật
                          Chia nhỏ & Tập ngược (Reverse Chunking) + tách tay HS trước khi ghép HT.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick Promote / Reset + Detailed Score Recorder */}
                  <div
                    className="space-y-3 border-t pt-3.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => promoteVaultItem(item.id)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: 'var(--status-success-soft)',
                          borderColor: 'var(--status-success)',
                          color: 'var(--status-success)',
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>≤ 1 lỗi nhỏ → Thăng hạng</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => resetVaultItem(item.id)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: 'var(--status-danger-soft)',
                          borderColor: 'var(--status-danger)',
                          color: 'var(--status-danger)',
                        }}
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>≥ 2 vị trí vấp → Reset Ngày 1</span>
                      </button>
                    </div>

                    <details className="surface-muted rounded-xl px-3.5 py-2.5 text-xs">
                      <summary className="text-theme-secondary cursor-pointer font-semibold">
                        Chấm chi tiết lỗi & điểm vấp (lần trước: {item.lastRunErrors} lỗi,{' '}
                        {item.lastStumblingSpots} chỗ vấp)
                      </summary>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5">
                          <span>Lỗi nhỏ:</span>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={draft.minorErrors}
                            onChange={(e) =>
                              setEvalDrafts((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...draft,
                                  minorErrors: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="surface-card font-mono-tabular w-14 rounded-lg px-2 py-1"
                          />
                        </label>
                        <label className="flex items-center gap-1.5">
                          <span>Chỗ vấp:</span>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={draft.stumblingSpots}
                            onChange={(e) =>
                              setEvalDrafts((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...draft,
                                  stumblingSpots: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="surface-card font-mono-tabular w-14 rounded-lg px-2 py-1"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => recordVaultReview(item.id, draft)}
                          className="min-h-[36px] rounded-lg px-3.5 py-1.5 font-bold text-white"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          Lưu lượt ôn
                        </button>
                      </div>
                    </details>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 21 Milestone Vault Pieces Catalog */}
      <section className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h2 className="text-2xl font-bold">
                Danh mục {MASTER_TRACKER.milestone_vault_repertoire.length} Tác phẩm Cột mốc Toàn
                trình
              </h2>
              <p className="text-theme-muted text-xs">
                Kích hoạt bất kỳ tác phẩm cột mốc nào (V_01 đến V_20, gồm nhánh M14A & M14B) để đưa
                vào chu kỳ bảo trì.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {MASTER_TRACKER.milestone_vault_repertoire.map((milestone) => {
            const isActivated = activatedMilestoneIds.has(milestone.vault_id);
            return (
              <div
                key={milestone.vault_id}
                className="surface-muted flex flex-col justify-between rounded-2xl p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-bold">
                      {milestone.vault_id} • {milestone.module_id}
                    </span>
                    <span className="font-mono-tabular text-theme-muted text-[11px]">
                      {milestone.target_bpm}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold leading-snug">{milestone.piece_name}</h3>
                  <p className="text-theme-muted text-[11px] leading-relaxed">
                    Điều kiện vào kho: {milestone.vault_entry_rule}
                  </p>
                </div>

                <div className="mt-3 pt-2">
                  {isActivated ? (
                    <span
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--status-success-soft)',
                        color: 'var(--status-success)',
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Đã có trong Kho ôn tập</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => activateMilestoneVaultPiece(milestone.vault_id)}
                      className="surface-card flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors hover:opacity-85"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Đưa vào Kho ôn tập</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
