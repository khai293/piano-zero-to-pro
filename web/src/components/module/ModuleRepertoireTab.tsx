import { AlertCircle, BookOpenCheck, Gauge, Music, Play } from 'lucide-react';
import { useAppStore } from '../../state/useAppStore';
import type { CurriculumModule } from '../../types/curriculum';
import { ReadableText } from './ReadableText';

export interface ModuleRepertoireTabProps {
  module: CurriculumModule;
}

export function ModuleRepertoireTab({ module }: ModuleRepertoireTabProps) {
  const { launchMetronomeAtBpm } = useAppStore();

  return (
    <div className="space-y-6">
      {/* Repertoire Breakdown & Reverse Chunking */}
      {module.repertoire_breakdown.map((piece, pieceIdx) => {
        const sortedChunks = [...piece.chunks].sort((a, b) => a.practice_order - b.practice_order);

        return (
          <section
            key={`${piece.piece_name}-${pieceIdx}`}
            className="surface-card space-y-4 rounded-2xl p-5"
            aria-labelledby={`piece-heading-${pieceIdx}`}
          >
            {/* Piece Header */}
            <div className="border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Music className="h-3.5 w-3.5" aria-hidden="true" />
                  Tác phẩm {pieceIdx + 1}
                </span>
                <span className="surface-muted font-mono-tabular rounded-lg px-2.5 py-1 font-semibold text-theme-secondary">
                  {piece.total_measures} ô nhịp
                </span>
                <span className="surface-muted font-mono-tabular rounded-lg px-2.5 py-1 font-semibold text-theme-secondary">
                  Nhịp {piece.time_signature}
                </span>
                <span className="surface-muted rounded-lg px-2.5 py-1 font-medium text-theme-secondary">
                  {piece.key_or_position}
                </span>
              </div>

              <h2
                id={`piece-heading-${pieceIdx}`}
                className="mt-2.5 text-lg font-bold text-theme-primary"
              >
                {piece.piece_name}
              </h2>

              <div className="surface-muted mt-3 rounded-xl p-3.5">
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-theme-primary">
                  Quy trình Tập tách tay (HS trước HT)
                </p>
                <p className="text-sm leading-relaxed text-theme-secondary">
                  {piece.hs_before_ht_protocol}
                </p>
              </div>
            </div>

            {/* Sorted Reverse Chunking Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-theme-primary">
                  Chia cụm Tập ngược (Reverse Chunking — Sắp xếp theo thứ tự tập)
                </h3>
                <span className="text-xs text-theme-muted">{sortedChunks.length} cụm</span>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {sortedChunks.map((chunk) => (
                  <article
                    key={`${pieceIdx}-${chunk.chunk_id}-${chunk.practice_order}`}
                    className="surface-muted flex flex-col justify-between gap-3 rounded-2xl p-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono-tabular rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                          >
                            Thứ tự #{chunk.practice_order} • {chunk.chunk_id}
                          </span>
                          <span className="font-mono-tabular text-xs font-bold text-theme-primary">
                            Ô {chunk.measures}
                          </span>
                        </div>

                        <span
                          className="font-mono-tabular inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--accent-secondary-soft)',
                            color: 'var(--accent-secondary)',
                          }}
                        >
                          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                          {chunk.bpm_start} → {chunk.bpm_target} BPM
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-theme-secondary">
                        <strong className="text-theme-primary">Chiến lược HS/HT: </strong>
                        {chunk.hs_before_ht}
                      </p>

                      <div className="callout-warning rounded-xl p-3 text-xs leading-relaxed">
                        <div
                          className="mb-1 flex items-center gap-1.5 font-bold"
                          style={{ color: 'var(--status-warning)' }}
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Bẫy thường gặp & Cách sửa</span>
                        </div>
                        <ReadableText
                          text={chunk.common_traps_and_fixes}
                          className="!text-xs !text-theme-primary"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => launchMetronomeAtBpm(chunk.bpm_start)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-secondary)' }}
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bấm chạy Metronome ở BPM này ({chunk.bpm_start})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => launchMetronomeAtBpm(chunk.bpm_target)}
                        aria-label={`Chạy Metronome ở tốc độ đích ${chunk.bpm_target} BPM`}
                        className="font-mono-tabular min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        Đích: {chunk.bpm_target} BPM
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Piece-level traps summary */}
            {piece.piece_level_traps_summary.length > 0 && (
              <div className="surface-muted rounded-2xl p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-theme-primary">
                  Tổng kết Bẫy Toàn bài
                </p>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-theme-secondary">
                  {piece.piece_level_traps_summary.map((trap, trapIdx) => (
                    <li key={trapIdx}>{trap}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}

      {/* Sight Reading Material */}
      <section className="surface-card rounded-2xl p-5" aria-labelledby="sight-reading-heading">
        <div className="mb-3 flex items-center gap-2">
          <BookOpenCheck
            className="h-5 w-5"
            style={{ color: 'var(--accent-secondary)' }}
            aria-hidden="true"
          />
          <h2 id="sight-reading-heading" className="text-lg font-bold text-theme-primary">
            Tài liệu Thị tấu Hàng ngày (Sight-Reading)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="surface-muted rounded-xl p-4 lg:col-span-2">
            <p className="text-sm font-bold text-theme-primary">
              {module.sight_reading_material.source}
            </p>
            <p className="mt-1 text-xs text-theme-muted">
              {module.sight_reading_material.level_note}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-theme-secondary">
              {module.sight_reading_material.daily_protocol}
            </p>
          </div>

          <div className="surface-muted space-y-2 rounded-xl p-4 text-xs">
            <p className="font-bold uppercase tracking-wide text-theme-primary">Chỉ số Mục tiêu</p>
            <div>
              <span className="text-theme-muted">Tốc độ: </span>
              <span className="font-semibold text-theme-primary">
                {module.sight_reading_material.target_metrics.bpm}
              </span>
            </div>
            <div>
              <span className="text-theme-muted">Lỗi tối đa: </span>
              <span className="font-semibold text-theme-primary">
                {module.sight_reading_material.target_metrics.max_errors}
              </span>
            </div>
            <div>
              <span className="text-theme-muted">Giới hạn đọc: </span>
              <span className="font-semibold text-theme-primary">
                {module.sight_reading_material.target_metrics.reading_speed_limit}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
