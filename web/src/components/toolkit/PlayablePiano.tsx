import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildKeyboardNotes, playNote, type PianoKeySpec } from '../../utils/audio';

export interface PlayablePianoProps {
  startPitch?: string;
  endPitch?: string;
  showLabels?: boolean;
  showShortcuts?: boolean;
  enableKeyboardInput?: boolean;
  highlightPitch?: string | null;
  feedbackState?: { pitch: string; status: 'correct' | 'wrong' } | null;
  onKeyPress?: (key: PianoKeySpec) => void;
  compact?: boolean;
  disabled?: boolean;
}

interface PositionedBlackKey {
  spec: PianoKeySpec;
  afterWhiteIndex: number;
}

/**
 * Computes white key order and black key seam positions for an arbitrary pitch range.
 */
function computePianoLayout(keys: PianoKeySpec[]): {
  whiteKeys: PianoKeySpec[];
  blackKeys: PositionedBlackKey[];
} {
  const whiteKeys: PianoKeySpec[] = [];
  const blackKeys: PositionedBlackKey[] = [];

  for (const key of keys) {
    if (key.isBlack) {
      blackKeys.push({ spec: key, afterWhiteIndex: whiteKeys.length });
    } else {
      whiteKeys.push(key);
    }
  }

  return { whiteKeys, blackKeys };
}

/**
 * Interactive Web Audio piano keyboard supporting mouse, touch, and optional computer keyboard shortcuts.
 */
export function PlayablePiano({
  startPitch = 'C3',
  endPitch = 'C6',
  showLabels = true,
  showShortcuts = false,
  enableKeyboardInput = false,
  highlightPitch = 'C4',
  feedbackState = null,
  onKeyPress,
  compact = false,
  disabled = false,
}: PlayablePianoProps) {
  const keys = useMemo(() => buildKeyboardNotes(startPitch, endPitch), [startPitch, endPitch]);
  const { whiteKeys, blackKeys } = useMemo(() => computePianoLayout(keys), [keys]);
  const [activePitches, setActivePitches] = useState<Record<string, boolean>>({});
  const timeoutsRef = useRef<number[]>([]);

  const whiteKeyWidth = compact ? 30 : 38;
  const blackKeyWidth = compact ? 19 : 24;
  const whiteKeyHeight = compact ? 120 : 154;
  const blackKeyHeight = compact ? 72 : 94;

  useEffect(() => {
    return () => {
      for (const timerId of timeoutsRef.current) {
        window.clearTimeout(timerId);
      }
      timeoutsRef.current = [];
    };
  }, []);

  const triggerKey = useCallback(
    (key: PianoKeySpec) => {
      if (disabled) {
        return;
      }
      playNote(key.scientificPitch, 0.85, 0.72);
      setActivePitches((prev) => ({ ...prev, [key.scientificPitch]: true }));
      const timerId = window.setTimeout(() => {
        setActivePitches((prev) => {
          const next = { ...prev };
          delete next[key.scientificPitch];
          return next;
        });
      }, 190);
      timeoutsRef.current.push(timerId);
      onKeyPress?.(key);
    },
    [disabled, onKeyPress],
  );

  useEffect(() => {
    if (!enableKeyboardInput || disabled) {
      return;
    }

    const shortcutMap = new Map<string, PianoKeySpec>();
    for (const key of keys) {
      if (key.shortcutKey) {
        shortcutMap.set(key.shortcutKey.toUpperCase(), key);
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const matched = shortcutMap.get(event.key.toUpperCase());
      if (matched) {
        event.preventDefault();
        triggerKey(matched);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, enableKeyboardInput, keys, triggerKey]);

  const totalWidth = whiteKeys.length * whiteKeyWidth;

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div
        className="relative mx-auto select-none rounded-2xl border p-2.5 shadow-inner"
        style={{
          width: `${totalWidth + 20}px`,
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-strong)',
        }}
        role="group"
        aria-label={`Bàn phím piano từ ${startPitch} đến ${endPitch}`}
      >
        <div
          className="relative"
          style={{ width: `${totalWidth}px`, height: `${whiteKeyHeight}px` }}
        >
          {whiteKeys.map((key, index) => {
            const isPressed = Boolean(activePitches[key.scientificPitch]);
            const isHighlighted = highlightPitch === key.scientificPitch;
            const isCorrect =
              feedbackState?.pitch === key.scientificPitch && feedbackState.status === 'correct';
            const isWrong =
              feedbackState?.pitch === key.scientificPitch && feedbackState.status === 'wrong';

            const bgClass = isCorrect
              ? 'bg-emerald-200 dark:bg-emerald-700/80 border-emerald-600'
              : isWrong
                ? 'bg-rose-200 dark:bg-rose-800/80 border-rose-600'
                : isPressed
                  ? 'bg-amber-100 dark:bg-amber-900/60'
                  : 'bg-white hover:bg-stone-50 dark:bg-stone-100 dark:hover:bg-stone-200';

            return (
              <button
                key={key.scientificPitch}
                type="button"
                disabled={disabled}
                onClick={() => triggerKey(key)}
                aria-label={`Phím ${key.scientificPitch}`}
                data-pitch={key.scientificPitch}
                className={`absolute top-0 flex flex-col items-center justify-end rounded-b-xl border border-stone-300 pb-2 transition-colors ${bgClass} ${
                  disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                }`}
                style={{
                  left: `${index * whiteKeyWidth}px`,
                  width: `${whiteKeyWidth}px`,
                  height: `${whiteKeyHeight}px`,
                }}
              >
                {isHighlighted && (
                  <span
                    className="mb-1 h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    title="Đô giữa (Middle C — C4)"
                  />
                )}
                {showShortcuts && key.shortcutKey && (
                  <span className="mb-0.5 rounded bg-stone-200 px-1 text-[9px] font-semibold text-stone-700">
                    {key.shortcutKey}
                  </span>
                )}
                {(showLabels || key.scientificPitch === 'C4') && (
                  <span
                    className={`font-mono-tabular text-[10px] font-semibold ${
                      key.scientificPitch === 'C4' ? 'text-amber-700' : 'text-stone-600'
                    }`}
                  >
                    {showLabels ? key.label : 'C4'}
                  </span>
                )}
              </button>
            );
          })}

          {blackKeys.map(({ spec, afterWhiteIndex }) => {
            const isPressed = Boolean(activePitches[spec.scientificPitch]);
            const isCorrect =
              feedbackState?.pitch === spec.scientificPitch && feedbackState.status === 'correct';
            const isWrong =
              feedbackState?.pitch === spec.scientificPitch && feedbackState.status === 'wrong';

            const bgClass = isCorrect
              ? 'bg-emerald-600 border-emerald-400'
              : isWrong
                ? 'bg-rose-600 border-rose-400'
                : isPressed
                  ? 'bg-amber-700'
                  : 'bg-stone-900 hover:bg-stone-800';

            const leftOffset = Math.max(0, afterWhiteIndex * whiteKeyWidth - blackKeyWidth / 2);

            return (
              <button
                key={spec.scientificPitch}
                type="button"
                disabled={disabled}
                onClick={() => triggerKey(spec)}
                aria-label={`Phím ${spec.scientificPitch}`}
                data-pitch={spec.scientificPitch}
                className={`absolute top-0 z-10 flex flex-col items-center justify-end rounded-b-lg border border-stone-950 pb-1.5 text-white shadow-md transition-colors ${bgClass} ${
                  disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                }`}
                style={{
                  left: `${leftOffset}px`,
                  width: `${blackKeyWidth}px`,
                  height: `${blackKeyHeight}px`,
                }}
              >
                {showShortcuts && spec.shortcutKey && (
                  <span className="mb-0.5 rounded bg-stone-700 px-1 text-[8px] font-semibold text-stone-100">
                    {spec.shortcutKey}
                  </span>
                )}
                {showLabels && (
                  <span className="font-mono-tabular text-[8px] font-medium text-stone-200">
                    {spec.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
