import { useMemo } from 'react';
import { buildKeyboardNotes, parseScientificPitch, type PianoKeySpec } from '../../utils/audio';
import type { Hand } from '../../types/lesson';

export interface KeyboardDiagramProps {
  startPitch?: string;
  endPitch?: string;
  highlightedKeys?: string[];
  fingers?: (number | null)[];
  hand?: Hand;
  keyHands?: ('L' | 'R' | undefined)[];
  pressedKeys?: string[];
  detectedPitch?: string | null;
  detectedStatus?: 'correct' | 'wrong' | 'neutral';
  showLabels?: boolean;
  compact?: boolean;
  onKeyClick?: (pitch: string) => void;
  ariaLabel?: string;
}

interface PositionedBlackKey {
  spec: PianoKeySpec;
  afterWhiteIndex: number;
}

interface TargetHighlight {
  finger: number | null;
  hand: 'L' | 'R' | 'both';
}

function getHandPalette(
  hand: 'L' | 'R' | 'both',
  isBlack: boolean,
): {
  fill: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
} {
  if (hand === 'L') {
    return {
      fill: isBlack ? '#1F4E52' : '#CFE9EA',
      stroke: '#2C5F63',
      badgeBg: '#2C5F63',
      badgeText: '#FFFFFF',
    };
  }
  if (hand === 'R') {
    return {
      fill: isBlack ? '#714820' : '#F4DFC4',
      stroke: '#8A5A2B',
      badgeBg: '#8A5A2B',
      badgeText: '#FFFFFF',
    };
  }
  return {
    fill: isBlack ? '#4F4270' : '#E7DFF5',
    stroke: '#6B5B95',
    badgeBg: '#6B5B95',
    badgeText: '#FFFFFF',
  };
}

function normalizePitchToMidi(pitch: string): number | null {
  return parseScientificPitch(pitch)?.midi ?? null;
}

/**
 * Crisp SVG piano diagram supporting arbitrary pitch ranges, finger badges, hand color coding,
 * press states, and live microphone note highlighting.
 */
export function KeyboardDiagram({
  startPitch = 'C3',
  endPitch = 'C5',
  highlightedKeys = [],
  fingers = [],
  hand = 'R',
  keyHands = [],
  pressedKeys = [],
  detectedPitch = null,
  detectedStatus = 'neutral',
  showLabels = true,
  compact = false,
  onKeyClick,
  ariaLabel,
}: KeyboardDiagramProps) {
  const keys = useMemo(() => buildKeyboardNotes(startPitch, endPitch), [startPitch, endPitch]);

  const { whiteKeys, blackKeys } = useMemo(() => {
    const whites: PianoKeySpec[] = [];
    const blacks: PositionedBlackKey[] = [];
    for (const key of keys) {
      if (key.isBlack) {
        blacks.push({ spec: key, afterWhiteIndex: whites.length });
      } else {
        whites.push(key);
      }
    }
    return { whiteKeys: whites, blackKeys: blacks };
  }, [keys]);

  const highlightByMidi = useMemo(() => {
    const map = new Map<number, TargetHighlight>();
    highlightedKeys.forEach((pitch, idx) => {
      const midi = normalizePitchToMidi(pitch);
      if (midi === null) {
        return;
      }
      const keyHand = keyHands[idx] ?? hand;
      const finger = fingers[idx] ?? null;
      map.set(midi, { finger, hand: keyHand });
    });
    return map;
  }, [fingers, hand, highlightedKeys, keyHands]);

  const pressedMidis = useMemo(() => {
    const set = new Set<number>();
    for (const pitch of pressedKeys) {
      const midi = normalizePitchToMidi(pitch);
      if (midi !== null) {
        set.add(midi);
      }
    }
    return set;
  }, [pressedKeys]);

  const detectedMidi = useMemo(
    () => (detectedPitch ? normalizePitchToMidi(detectedPitch) : null),
    [detectedPitch],
  );

  const whiteW = compact ? 30 : 38;
  const blackW = compact ? 19 : 24;
  const whiteH = compact ? 116 : 146;
  const blackH = compact ? 70 : 88;
  const padX = 8;
  const padY = 8;
  const totalW = whiteKeys.length * whiteW + padX * 2;
  const totalH = whiteH + padY * 2;

  if (whiteKeys.length === 0) {
    return null;
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${totalW} ${totalH}`}
        className="mx-auto block h-auto w-full select-none"
        style={{ maxWidth: `${Math.max(360, totalW)}px` }}
        role="img"
        aria-label={ariaLabel ?? `Sơ đồ phím đàn từ ${startPitch} đến ${endPitch}`}
      >
        <rect
          x="1"
          y="1"
          width={totalW - 2}
          height={totalH - 2}
          rx="12"
          fill="var(--bg-surface-muted)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
        />

        {/* White keys */}
        {whiteKeys.map((key, idx) => {
          const x = padX + idx * whiteW;
          const y = padY;
          const highlight = highlightByMidi.get(key.midi);
          const isPressed = pressedMidis.has(key.midi);
          const isDetected = detectedMidi === key.midi;
          const isMiddleC = key.scientificPitch === 'C4';

          let fill = '#FFFFFF';
          let stroke = '#CFC2AF';
          let strokeWidth = 1.2;

          if (highlight) {
            const palette = getHandPalette(highlight.hand, false);
            fill = palette.fill;
            stroke = palette.stroke;
            strokeWidth = 2;
          }
          if (isPressed) {
            fill = '#E5B374';
            stroke = '#8A5A2B';
            strokeWidth = 2.2;
          }
          if (isDetected) {
            fill =
              detectedStatus === 'correct'
                ? '#BFE8D1'
                : detectedStatus === 'wrong'
                  ? '#F7C9C9'
                  : '#D9EEF0';
            stroke =
              detectedStatus === 'correct'
                ? '#2A6F4E'
                : detectedStatus === 'wrong'
                  ? '#A63232'
                  : '#2C5F63';
            strokeWidth = 2.5;
          }

          const badgePalette = highlight ? getHandPalette(highlight.hand, false) : null;

          return (
            <g
              key={key.scientificPitch}
              className={onKeyClick ? 'cursor-pointer' : undefined}
              onClick={onKeyClick ? () => onKeyClick(key.scientificPitch) : undefined}
            >
              <rect
                x={x + 0.5}
                y={isPressed ? y + 2 : y}
                width={whiteW - 1}
                height={isPressed ? whiteH - 2 : whiteH}
                rx="4"
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />

              {isMiddleC && (
                <circle cx={x + whiteW / 2} cy={y + whiteH - 28} r="3" fill="#8A5A2B" />
              )}

              {highlight && highlight.finger !== null && badgePalette && (
                <g>
                  <circle
                    cx={x + whiteW / 2}
                    cy={y + whiteH - 46}
                    r={compact ? 8.5 : 10}
                    fill={badgePalette.badgeBg}
                  />
                  <text
                    x={x + whiteW / 2}
                    y={y + whiteH - (compact ? 42.5 : 42)}
                    textAnchor="middle"
                    fontSize={compact ? 10 : 11}
                    fontWeight="bold"
                    fill={badgePalette.badgeText}
                  >
                    {highlight.finger}
                  </text>
                </g>
              )}

              {showLabels && (
                <text
                  x={x + whiteW / 2}
                  y={y + whiteH - 8}
                  textAnchor="middle"
                  fontSize={compact ? 9 : 10}
                  fontWeight={key.scientificPitch.startsWith('C') ? 'bold' : 'medium'}
                  fill="#574F45"
                >
                  {key.scientificPitch}
                </text>
              )}
            </g>
          );
        })}

        {/* Black keys */}
        {blackKeys.map(({ spec, afterWhiteIndex }) => {
          const x = padX + afterWhiteIndex * whiteW - blackW / 2;
          const y = padY;
          const highlight = highlightByMidi.get(spec.midi);
          const isPressed = pressedMidis.has(spec.midi);
          const isDetected = detectedMidi === spec.midi;

          let fill = '#221E1A';
          let stroke = '#12100E';
          let strokeWidth = 1;

          if (highlight) {
            const palette = getHandPalette(highlight.hand, true);
            fill = palette.fill;
            stroke = palette.stroke;
            strokeWidth = 2;
          }
          if (isPressed) {
            fill = '#B3783C';
            stroke = '#FFFDF9';
            strokeWidth = 1.8;
          }
          if (isDetected) {
            fill =
              detectedStatus === 'correct'
                ? '#2A6F4E'
                : detectedStatus === 'wrong'
                  ? '#A63232'
                  : '#2C5F63';
            stroke = '#FFFFFF';
            strokeWidth = 2;
          }

          return (
            <g
              key={spec.scientificPitch}
              className={onKeyClick ? 'cursor-pointer' : undefined}
              onClick={onKeyClick ? () => onKeyClick(spec.scientificPitch) : undefined}
            >
              <rect
                x={x}
                y={isPressed ? y + 1.5 : y}
                width={blackW}
                height={isPressed ? blackH - 1.5 : blackH}
                rx="3"
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />
              {highlight && highlight.finger !== null && (
                <g>
                  <circle
                    cx={x + blackW / 2}
                    cy={y + blackH - 14}
                    r={compact ? 7 : 8}
                    fill="#FFFDF9"
                  />
                  <text
                    x={x + blackW / 2}
                    y={y + blackH - (compact ? 10.5 : 10)}
                    textAnchor="middle"
                    fontSize={compact ? 9 : 10}
                    fontWeight="bold"
                    fill="#1F1B16"
                  >
                    {highlight.finger}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
