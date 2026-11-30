import { useMemo } from 'react';
import { parseScientificPitch } from '../../utils/audio';
import type { StaffNote } from '../../types/lesson';

export interface StaffViewProps {
  clef: 'treble' | 'bass' | 'grand';
  notes: StaffNote[];
  timeSignature?: string;
  activeIndex?: number | null;
  completedCount?: number;
  showNoteNames?: boolean;
  onNoteClick?: (note: StaffNote, index: number) => void;
  ariaLabel?: string;
}

const DIATONIC_ORDER: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

const TREBLE_BOTTOM_DIATONIC = 4 * 7 + 2; // E4 = 30
const TREBLE_TOP_DIATONIC = 5 * 7 + 3; // F5 = 38
const TREBLE_MID_DIATONIC = 4 * 7 + 6; // B4 = 34

const BASS_BOTTOM_DIATONIC = 2 * 7 + 4; // G2 = 18
const BASS_TOP_DIATONIC = 3 * 7 + 5; // A3 = 26
const BASS_MID_DIATONIC = 3 * 7 + 1; // D3 = 22

const LINE_SPACING = 12;
const HALF_SPACE = LINE_SPACING / 2;

function getDiatonicIndex(pitch: string): {
  diatonic: number;
  accidental: '#' | 'b' | '';
  label: string;
} | null {
  const parsed = parseScientificPitch(pitch);
  if (!parsed) {
    return null;
  }
  const diatonic = parsed.octave * 7 + DIATONIC_ORDER[parsed.noteLetter];
  return {
    diatonic,
    accidental: parsed.accidental,
    label: parsed.scientificPitch,
  };
}

function renderTrebleClef(x: number, bottomY: number) {
  const gLineY = bottomY - LINE_SPACING; // G4 is 2nd line from bottom
  return (
    <g aria-hidden="true">
      <path
        d={`M ${x + 12} ${gLineY + 18}
           C ${x + 4} ${gLineY + 18}, ${x + 2} ${gLineY + 6}, ${x + 11} ${gLineY + 2}
           C ${x + 20} ${gLineY - 2}, ${x + 24} ${gLineY + 10}, ${x + 14} ${gLineY + 12}
           C ${x + 5} ${gLineY + 14}, ${x + 3} ${gLineY - 8}, ${x + 15} ${gLineY - 24}
           C ${x + 20} ${gLineY - 31}, ${x + 15} ${gLineY - 40}, ${x + 12} ${gLineY - 30}
           L ${x + 12} ${gLineY + 24}
           C ${x + 12} ${gLineY + 30}, ${x + 5} ${gLineY + 31}, ${x + 4} ${gLineY + 25}`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function renderBassClef(x: number, bottomY: number) {
  const fLineY = bottomY - LINE_SPACING * 3; // F3 is 4th line from bottom
  return (
    <g aria-hidden="true">
      <circle cx={x + 6} cy={fLineY} r="3.4" fill="var(--text-primary)" />
      <path
        d={`M ${x + 6} ${fLineY}
           C ${x + 11} ${fLineY - 12}, ${x + 23} ${fLineY - 8}, ${x + 22} ${fLineY + 4}
           C ${x + 21} ${fLineY + 15}, ${x + 11} ${fLineY + 22}, ${x + 3} ${fLineY + 26}`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx={x + 27} cy={fLineY - 5} r="2.1" fill="var(--text-primary)" />
      <circle cx={x + 27} cy={fLineY + 6} r="2.1" fill="var(--text-primary)" />
    </g>
  );
}

function renderTimeSignature(x: number, topY: number, timeSignature: string) {
  const parts = timeSignature.split('/');
  if (parts.length !== 2) {
    return null;
  }
  const [top, bottom] = parts;
  return (
    <g aria-hidden="true">
      <text
        x={x}
        y={topY + LINE_SPACING * 1.75}
        textAnchor="middle"
        fontSize="18"
        fontWeight="bold"
        fill="var(--text-primary)"
      >
        {top}
      </text>
      <text
        x={x}
        y={topY + LINE_SPACING * 3.75}
        textAnchor="middle"
        fontSize="18"
        fontWeight="bold"
        fill="var(--text-primary)"
      >
        {bottom}
      </text>
    </g>
  );
}

function getLedgerDiatonics(
  diatonic: number,
  bottomDiatonic: number,
  topDiatonic: number,
): number[] {
  const ledgers: number[] = [];
  if (diatonic <= bottomDiatonic - 2) {
    for (let d = bottomDiatonic - 2; d >= diatonic; d -= 2) {
      ledgers.push(d);
    }
  } else if (diatonic >= topDiatonic + 2) {
    for (let d = topDiatonic + 2; d <= diatonic; d += 2) {
      ledgers.push(d);
    }
  }
  return ledgers;
}

/**
 * Crisp SVG musical staff supporting treble, bass, and grand staves, ledger lines,
 * accidentals, durations (w, hd, h, q, e), time signature, and an interactive playback cursor.
 */
export function StaffView({
  clef,
  notes,
  timeSignature,
  activeIndex = null,
  completedCount = 0,
  showNoteNames = false,
  onNoteClick,
  ariaLabel,
}: StaffViewProps) {
  const parsedNotes = useMemo(
    () =>
      notes.map((note, idx) => ({
        note,
        idx,
        parsed: getDiatonicIndex(note.pitch),
      })),
    [notes],
  );

  const isGrand = clef === 'grand';
  const trebleTopY = 44;
  const trebleBottomY = trebleTopY + LINE_SPACING * 4;
  const bassTopY = isGrand ? trebleBottomY + 62 : 44;
  const bassBottomY = bassTopY + LINE_SPACING * 4;

  const leftPad = isGrand ? 26 : 18;
  const clefX = leftPad + 6;
  const timeSigX = clefX + 46;
  const firstNoteX = timeSignature ? timeSigX + 34 : clefX + 46;
  const noteStepX = 52;
  const totalWidth = Math.max(360, firstNoteX + Math.max(1, notes.length) * noteStepX + 24);
  const totalHeight = (isGrand ? bassBottomY : trebleBottomY) + (showNoteNames ? 52 : 38);

  const renderStaffLines = (topY: number) =>
    [0, 1, 2, 3, 4].map((lineIdx) => {
      const y = topY + lineIdx * LINE_SPACING;
      return (
        <line
          key={`${topY}-${lineIdx}`}
          x1={leftPad}
          y1={y}
          x2={totalWidth - 16}
          y2={y}
          stroke="var(--border-strong)"
          strokeWidth="1.4"
        />
      );
    });

  return (
    <div
      className="w-full overflow-x-auto rounded-xl border p-2"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-elevated)' }}
    >
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="mx-auto block h-auto w-full select-none"
        style={{ minWidth: `${Math.min(340, totalWidth)}px`, maxWidth: `${totalWidth}px` }}
        role="img"
        aria-label={
          ariaLabel ??
          `Khuông nhạc ${clef === 'treble' ? 'khóa Sol' : clef === 'bass' ? 'khóa Fa' : 'đại khuông 2 khóa'}`
        }
      >
        {/* Grand staff brace & connecting barline */}
        {isGrand && (
          <g>
            <line
              x1={leftPad}
              y1={trebleTopY}
              x2={leftPad}
              y2={bassBottomY}
              stroke="var(--text-primary)"
              strokeWidth="2.2"
            />
            <path
              d={`M ${leftPad - 4} ${trebleTopY}
                 C ${leftPad - 15} ${trebleTopY + 24}, ${leftPad - 5} ${(trebleTopY + bassBottomY) / 2 - 8}, ${leftPad - 16} ${(trebleTopY + bassBottomY) / 2}
                 C ${leftPad - 5} ${(trebleTopY + bassBottomY) / 2 + 8}, ${leftPad - 15} ${bassBottomY - 24}, ${leftPad - 4} ${bassBottomY}`}
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Staff lines & clefs */}
        {(clef === 'treble' || isGrand) && (
          <g>
            {renderStaffLines(trebleTopY)}
            {renderTrebleClef(clefX, trebleBottomY)}
            {timeSignature && renderTimeSignature(timeSigX, trebleTopY, timeSignature)}
          </g>
        )}

        {(clef === 'bass' || isGrand) && (
          <g>
            {renderStaffLines(bassTopY)}
            {renderBassClef(clefX, bassBottomY)}
            {timeSignature && renderTimeSignature(timeSigX, bassTopY, timeSignature)}
          </g>
        )}

        {/* End barline */}
        <line
          x1={totalWidth - 16}
          y1={clef === 'bass' ? bassTopY : trebleTopY}
          x2={totalWidth - 16}
          y2={clef === 'treble' ? trebleBottomY : bassBottomY}
          stroke="var(--text-primary)"
          strokeWidth="2"
        />

        {/* Notes */}
        {parsedNotes.map(({ note, idx, parsed }) => {
          if (!parsed) {
            return null;
          }
          const x = firstNoteX + idx * noteStepX;
          const useBass =
            clef === 'bass' || (isGrand && parsed.diatonic < TREBLE_BOTTOM_DIATONIC - 2);
          const bottomDiatonic = useBass ? BASS_BOTTOM_DIATONIC : TREBLE_BOTTOM_DIATONIC;
          const topDiatonic = useBass ? BASS_TOP_DIATONIC : TREBLE_TOP_DIATONIC;
          const midDiatonic = useBass ? BASS_MID_DIATONIC : TREBLE_MID_DIATONIC;
          const bottomY = useBass ? bassBottomY : trebleBottomY;

          const noteY = bottomY - (parsed.diatonic - bottomDiatonic) * HALF_SPACE;
          const ledgers = getLedgerDiatonics(parsed.diatonic, bottomDiatonic, topDiatonic);

          const isActive = activeIndex === idx;
          const isCompleted = idx < completedCount && !isActive;

          const noteColor = isActive
            ? 'var(--accent-primary)'
            : isCompleted
              ? 'var(--status-success)'
              : 'var(--text-primary)';

          const isHollow = note.duration === 'w' || note.duration === 'h' || note.duration === 'hd';
          const hasStem = note.duration !== 'w';
          const stemUp = parsed.diatonic < midDiatonic;
          const stemX = stemUp ? x + 6.5 : x - 6.5;
          const stemEndY = stemUp ? noteY - 32 : noteY + 32;

          return (
            <g
              key={`${note.pitch}-${idx}`}
              className={onNoteClick ? 'cursor-pointer' : undefined}
              onClick={onNoteClick ? () => onNoteClick(note, idx) : undefined}
            >
              {/* Active cursor highlight */}
              {isActive && (
                <rect
                  x={x - 18}
                  y={(useBass ? bassTopY : trebleTopY) - 18}
                  width="36"
                  height={LINE_SPACING * 4 + 36}
                  rx="8"
                  fill="var(--accent-primary-soft)"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.5"
                />
              )}

              {/* Ledger lines */}
              {ledgers.map((ledgerDiatonic) => {
                const ly = bottomY - (ledgerDiatonic - bottomDiatonic) * HALF_SPACE;
                return (
                  <line
                    key={ledgerDiatonic}
                    x1={x - 13}
                    y1={ly}
                    x2={x + 13}
                    y2={ly}
                    stroke="var(--text-primary)"
                    strokeWidth="1.4"
                  />
                );
              })}

              {/* Accidental */}
              {parsed.accidental && (
                <text
                  x={x - 16}
                  y={noteY + 5}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="bold"
                  fill={noteColor}
                >
                  {parsed.accidental === '#' ? '♯' : '♭'}
                </text>
              )}

              {/* Notehead */}
              <ellipse
                cx={x}
                cy={noteY}
                rx="7.2"
                ry="5.2"
                fill={isHollow ? 'var(--bg-surface-elevated)' : noteColor}
                stroke={noteColor}
                strokeWidth="2.1"
                transform={`rotate(-16 ${x} ${noteY})`}
              />

              {/* Dotted half augmentation dot */}
              {note.duration === 'hd' && (
                <circle cx={x + 12} cy={noteY - 1} r="2.4" fill={noteColor} />
              )}

              {/* Stem */}
              {hasStem && (
                <line
                  x1={stemX}
                  y1={noteY}
                  x2={stemX}
                  y2={stemEndY}
                  stroke={noteColor}
                  strokeWidth="1.9"
                />
              )}

              {/* Eighth note flag */}
              {note.duration === 'e' && (
                <path
                  d={
                    stemUp
                      ? `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY + 5}, ${stemX + 10} ${stemEndY + 13}, ${stemX + 5} ${stemEndY + 20}`
                      : `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY - 5}, ${stemX + 10} ${stemEndY - 13}, ${stemX + 5} ${stemEndY - 20}`
                  }
                  fill="none"
                  stroke={noteColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}

              {/* Finger badge */}
              {typeof note.finger === 'number' && (
                <text
                  x={x}
                  y={stemUp ? stemEndY - 6 : noteY - 14}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="bold"
                  fill="var(--accent-secondary)"
                >
                  {note.finger}
                </text>
              )}

              {/* Optional beginner note name */}
              {showNoteNames && (
                <text
                  x={x}
                  y={(isGrand ? bassBottomY : trebleBottomY) + 28}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill={isActive ? 'var(--accent-primary)' : 'var(--text-secondary)'}
                >
                  {parsed.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
