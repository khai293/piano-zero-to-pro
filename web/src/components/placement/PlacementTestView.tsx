import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  ListChecks,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PLACEMENT_TEST } from '../../data/curriculumLoader';
import { useMicListener } from '../../hooks/useMicListener';
import { useAppStore } from '../../state/useAppStore';
import type {
  ModuleId,
  PlacementTest1Item,
  PlacementTestItem,
  StageId,
} from '../../types/curriculum';
import { parseScientificPitch, playNote, type PianoKeySpec } from '../../utils/audio';
import { PlayablePiano } from '../toolkit/PlayablePiano';

interface Test1AttemptRecord {
  item: PlacementTest1Item;
  selectedPitch: string;
  isCorrect: boolean;
}

interface ComputedRouteOutcome {
  recommendedStage: StageId;
  recommendedModuleId: ModuleId;
  reason: string;
  highestTestPassed: number;
}

const LETTER_STEPS: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

const SANITY_PITCH_PAIRS: Array<{ label: string; first: string; second: string }> = [
  { label: '(a) C4 → E4', first: 'C4', second: 'E4' },
  { label: '(b) G4 → D4', first: 'G4', second: 'D4' },
  { label: '(c) E4 → E4', first: 'E4', second: 'E4' },
  { label: '(d) D4 → G4', first: 'D4', second: 'G4' },
  { label: '(e) F4 → C4', first: 'F4', second: 'C4' },
  { label: '(f) C4 → G4', first: 'C4', second: 'G4' },
];

function getDiatonicStaffY(scientificPitch: string, clefText: string): number {
  const match = scientificPitch.match(/^([A-G])(\d)$/);
  if (!match) {
    return 48;
  }
  const letter = match[1];
  const octave = Number.parseInt(match[2], 10);
  const diatonic = octave * 7 + (LETTER_STEPS[letter] ?? 0);
  const isTreble = clefText.toLowerCase().includes('treble');
  const bottomLineDiatonic = isTreble ? 4 * 7 + 2 : 2 * 7 + 4;
  const stepsAboveBottomLine = diatonic - bottomLineDiatonic;
  return 72 - stepsAboveBottomLine * 6;
}

function pitchesMatchStrict(inputPitch: string, expectedPitch: string): boolean {
  const inputParsed = parseScientificPitch(inputPitch);
  const expectedParsed = parseScientificPitch(expectedPitch);
  if (inputParsed && expectedParsed) {
    return inputParsed.midi === expectedParsed.midi;
  }
  return inputPitch.trim().toUpperCase() === expectedPitch.trim().toUpperCase();
}

/**
 * Renders a 5-line musical staff showing the exact line/space position of a Test 1 pitch.
 */
function StaffNotePreview({ item }: { item: PlacementTest1Item }) {
  const isTreble = item.clef.toLowerCase().includes('treble');
  const noteY = getDiatonicStaffY(item.scientific_pitch, item.clef);
  const needsLedgerLine = noteY >= 84 || noteY <= 12;

  return (
    <div
      className="surface-muted flex flex-col items-center justify-center rounded-2xl p-5"
      aria-label={`Khuông nhạc ${item.clef}: ${item.prompt_staff_position}`}
    >
      <svg viewBox="0 0 260 96" className="h-28 w-72 overflow-visible">
        {[24, 36, 48, 60, 72].map((y) => (
          <line
            key={y}
            x1="18"
            x2="242"
            y1={y}
            y2={y}
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
        ))}
        <text
          x="26"
          y={isTreble ? '64' : '54'}
          fontSize={isTreble ? '48' : '38'}
          fill="currentColor"
          className="select-none"
        >
          {isTreble ? '𝄞' : '𝄢'}
        </text>
        {needsLedgerLine && (
          <line x1="138" x2="174" y1={noteY} y2={noteY} stroke="currentColor" strokeWidth="1.8" />
        )}
        <ellipse
          cx="156"
          cy={noteY}
          rx="9"
          ry="6"
          transform={`rotate(-18 156 ${noteY})`}
          fill="var(--accent-primary)"
        />
      </svg>
      <span className="text-theme-secondary mt-2 text-center text-sm font-medium">
        {item.prompt_staff_position}
      </span>
    </div>
  );
}

/**
 * Interactive 15-minute Diagnostic Placement Test (Equipment checklist, Sanity Checks,
 * 20-Note Timed Challenge with real-piano Microphone Mode + clickable Web Audio keyboard fallback,
 * and Tests 2–5 routing).
 */
export function PlacementTestView() {
  const {
    placementResult,
    setPlacementResult,
    clearPlacementResult,
    openModule,
    launchMetronomeAtBpm,
    tutorSettings,
  } = useAppStore();

  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [checkedEquipment, setCheckedEquipment] = useState<Record<number, boolean>>({});
  const [showSanityChecks, setShowSanityChecks] = useState<boolean>(false);
  const [revealedSanityAnswers, setRevealedSanityAnswers] = useState<Record<string, boolean>>({});

  // Test 1 state
  const [showTest1Primer, setShowTest1Primer] = useState<boolean>(false);
  const [test1Phase, setTest1Phase] = useState<'idle' | 'running' | 'finished'>('idle');
  const [test1ItemIndex, setTest1ItemIndex] = useState<number>(0);
  const [test1StartMs, setTest1StartMs] = useState<number>(0);
  const [test1ElapsedMs, setTest1ElapsedMs] = useState<number>(0);
  const [test1Attempts, setTest1Attempts] = useState<Test1AttemptRecord[]>([]);
  const [test1Feedback, setTest1Feedback] = useState<{
    pitch: string;
    status: 'correct' | 'wrong';
    expectedLabel: string;
  } | null>(null);
  const [showCurrentHint, setShowCurrentHint] = useState<boolean>(false);
  const [hasAttemptedCurrent, setHasAttemptedCurrent] = useState<boolean>(false);
  const [test1Locked, setTest1Locked] = useState<boolean>(false);

  // Mic Mode for Test 1
  const mic = useMicListener({ minClarity: 0.84, minRms: 0.015, minNoteMs: 140 });
  const [micModeEnabled, setMicModeEnabled] = useState<boolean>(false);

  // Test 4 30-second silent sight-reading countdown
  const [sightReadSeconds, setSightReadSeconds] = useState<number>(30);
  const [sightReadRunning, setSightReadRunning] = useState<boolean>(false);

  // Final outcome shown at bottom / step completion
  const [sessionOutcome, setSessionOutcome] = useState<ComputedRouteOutcome | null>(null);

  const tests = PLACEMENT_TEST.tests;
  const test1Data = tests[0]?.test_1_detail;
  const test1Items = useMemo(() => test1Data?.items_and_answer_key ?? [], [test1Data]);
  const currentTest: PlacementTestItem | undefined = tests[activeStepIndex];

  // Sync saved tuning offset into mic listener
  useEffect(() => {
    mic.setTuningOffsetCents(tutorSettings.micTuningOffsetCents);
  }, [mic, tutorSettings.micTuningOffsetCents]);

  // Stop mic automatically when Test 1 finishes or user leaves Test 1
  useEffect(() => {
    if ((activeStepIndex !== 0 || test1Phase === 'finished') && mic.state === 'listening') {
      mic.stop();
      setMicModeEnabled(false);
    }
  }, [activeStepIndex, mic, test1Phase]);

  // Stopwatch tick during Test 1
  useEffect(() => {
    if (test1Phase !== 'running') {
      return;
    }
    const intervalId = window.setInterval(() => {
      setTest1ElapsedMs(performance.now() - test1StartMs);
    }, 100);
    return () => window.clearInterval(intervalId);
  }, [test1Phase, test1StartMs]);

  // 30-second countdown for Test 4 sight-reading preview
  useEffect(() => {
    if (!sightReadRunning) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setSightReadSeconds((prev) => {
        if (prev <= 1) {
          setSightReadRunning(false);
          playNote('A4', 0.35, 0.65);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [sightReadRunning]);

  const test1Metrics = useMemo(() => {
    const totalItems = test1Items.length || 20;
    const correctCount = test1Attempts.filter((a) => a.isCorrect).length;
    const errorsCount = totalItems - correctCount;
    const totalSeconds = Number((test1ElapsedMs / 1000).toFixed(1));
    const avgSeconds = Number((totalSeconds / totalItems).toFixed(2));
    const passedToTest2 = errorsCount <= 3 && avgSeconds <= 2.0;
    const isBorderlineM02 = errorsCount <= 3 && avgSeconds > 2.0 && avgSeconds <= 3.0;
    return {
      totalItems,
      correctCount,
      errorsCount,
      totalSeconds,
      avgSeconds,
      passedToTest2,
      isBorderlineM02,
    };
  }, [test1Attempts, test1ElapsedMs, test1Items.length]);

  const startTest1Challenge = useCallback(() => {
    setTest1Phase('running');
    setTest1ItemIndex(0);
    setTest1Attempts([]);
    setTest1Feedback(null);
    setShowCurrentHint(false);
    setHasAttemptedCurrent(false);
    setTest1Locked(false);
    setSessionOutcome(null);
    const now = performance.now();
    setTest1StartMs(now);
    setTest1ElapsedMs(0);
  }, []);

  const finalizePlacementRoute = useCallback(
    (outcome: ComputedRouteOutcome) => {
      setSessionOutcome(outcome);
      setPlacementResult({
        completedAt: new Date().toISOString(),
        recommendedStage: outcome.recommendedStage,
        recommendedModuleId: outcome.recommendedModuleId,
        test1Correct: test1Phase === 'finished' ? test1Metrics.correctCount : 0,
        test1TotalSeconds: test1Phase === 'finished' ? test1Metrics.totalSeconds : 0,
        test1AvgSeconds: test1Phase === 'finished' ? test1Metrics.avgSeconds : 0,
        highestTestPassed: outcome.highestTestPassed,
        notes: outcome.reason,
      });
    },
    [setPlacementResult, test1Metrics, test1Phase],
  );

  const evaluateTest1Pitch = useCallback(
    (inputPitch: string) => {
      if (test1Phase !== 'running' || test1Locked) {
        return;
      }
      const currentItem = test1Items[test1ItemIndex];
      if (!currentItem) {
        return;
      }

      const isCorrect = pitchesMatchStrict(inputPitch, currentItem.scientific_pitch);
      setHasAttemptedCurrent(true);
      setTest1Locked(true);
      setTest1Feedback({
        pitch: inputPitch,
        status: isCorrect ? 'correct' : 'wrong',
        expectedLabel: `${currentItem.expected_note_name_vi} (${currentItem.scientific_pitch})`,
      });

      const updatedAttempts: Test1AttemptRecord[] = [
        ...test1Attempts,
        {
          item: currentItem,
          selectedPitch: inputPitch,
          isCorrect,
        },
      ];
      setTest1Attempts(updatedAttempts);

      const finalElapsedMs = performance.now() - test1StartMs;
      const isLastItem = test1ItemIndex + 1 >= test1Items.length;

      window.setTimeout(() => {
        setTest1Feedback(null);
        setTest1Locked(false);
        if (isLastItem) {
          setTest1ElapsedMs(finalElapsedMs);
          setTest1Phase('finished');

          const totalItems = test1Items.length || 20;
          const correctCount = updatedAttempts.filter((a) => a.isCorrect).length;
          const errorsCount = totalItems - correctCount;
          const totalSec = Number((finalElapsedMs / 1000).toFixed(1));
          const avgSec = Number((totalSec / totalItems).toFixed(2));

          if (errorsCount > 3 || avgSec > 3.0) {
            const failRoute = tests[0]?.routing_rules.on_fail;
            const outcome: ComputedRouteOutcome = {
              recommendedStage: failRoute?.target_stage ?? 'STAGE_0',
              recommendedModuleId: failRoute?.target_module ?? 'M01',
              reason:
                failRoute?.reason ??
                'Cần xây dựng phản xạ nhận diện bàn phím và bản đồ 2 khóa quanh Đô giữa từ M01.',
              highestTestPassed: 0,
            };
            setSessionOutcome(outcome);
            setPlacementResult({
              completedAt: new Date().toISOString(),
              recommendedStage: outcome.recommendedStage,
              recommendedModuleId: outcome.recommendedModuleId,
              test1Correct: correctCount,
              test1TotalSeconds: totalSec,
              test1AvgSeconds: avgSec,
              highestTestPassed: 0,
              notes: outcome.reason,
            });
          } else if (avgSec > 2.0) {
            const outcome: ComputedRouteOutcome = {
              recommendedStage: 'STAGE_0',
              recommendedModuleId: 'M02',
              reason:
                test1Data?.scoring_and_routing_detail.borderline_guidance ??
                'Đúng >= 17/20 nốt nhưng tốc độ 2.1–3.0 giây/nốt: khuyến nghị vào M02 để củng cố bản đồ 2 khóa nhạc đạt <= 2 giây/nốt.',
              highestTestPassed: 0,
            };
            setSessionOutcome(outcome);
            setPlacementResult({
              completedAt: new Date().toISOString(),
              recommendedStage: outcome.recommendedStage,
              recommendedModuleId: outcome.recommendedModuleId,
              test1Correct: correctCount,
              test1TotalSeconds: totalSec,
              test1AvgSeconds: avgSec,
              highestTestPassed: 0,
              notes: outcome.reason,
            });
          }
        } else {
          setTest1ItemIndex((prev) => prev + 1);
          setShowCurrentHint(false);
          setHasAttemptedCurrent(false);
        }
      }, 360);
    },
    [
      setPlacementResult,
      test1Attempts,
      test1Data?.scoring_and_routing_detail.borderline_guidance,
      test1ItemIndex,
      test1Items,
      test1Locked,
      test1Phase,
      test1StartMs,
      tests,
    ],
  );

  // Ref keeps subscribeNote pointing to the latest evaluateTest1Pitch without re-subscribing
  const evaluatePitchRef = useRef(evaluateTest1Pitch);
  useEffect(() => {
    evaluatePitchRef.current = evaluateTest1Pitch;
  }, [evaluateTest1Pitch]);

  useEffect(() => {
    if (!micModeEnabled || mic.state !== 'listening' || test1Phase !== 'running') {
      return;
    }
    return mic.subscribeNote((note) => {
      evaluatePitchRef.current(note.pitch);
    });
  }, [mic, micModeEnabled, test1Phase]);

  const handleToggleMicMode = useCallback(async () => {
    if (micModeEnabled || mic.state === 'listening') {
      mic.stop();
      setMicModeEnabled(false);
    } else {
      setMicModeEnabled(true);
      await mic.start();
    }
  }, [mic, micModeEnabled]);

  const handleTest1PianoKey = useCallback(
    (key: PianoKeySpec) => {
      evaluateTest1Pitch(key.scientificPitch);
    },
    [evaluateTest1Pitch],
  );

  const playPitchPair = useCallback((first: string, second: string) => {
    playNote(first, 0.55, 0.72);
    window.setTimeout(() => {
      playNote(second, 0.75, 0.72);
    }, 520);
  }, []);

  const currentTest1Item = test1Items[test1ItemIndex];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Card */}
      <header className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                Chẩn đoán {PLACEMENT_TEST.estimated_duration_minutes} phút
              </span>
              <span className="text-theme-muted text-xs font-medium">
                Phân luồng chuẩn từ Giai đoạn 0 (M01) đến Giai đoạn 4 (M16)
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {PLACEMENT_TEST.title}
            </h1>
            <p className="text-theme-secondary text-base leading-relaxed">
              {PLACEMENT_TEST.purpose}
            </p>
          </div>

          {placementResult && (
            <div
              className="rounded-2xl border p-4 text-xs"
              style={{
                backgroundColor: 'var(--status-success-soft)',
                borderColor: 'var(--status-success)',
              }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--status-success)' }}>
                Kết quả xếp lớp đã lưu: {placementResult.recommendedModuleId} (
                {placementResult.recommendedStage})
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openModule(placementResult.recommendedModuleId)}
                  className="min-h-[44px] rounded-xl px-4 py-2 font-semibold text-white"
                  style={{ backgroundColor: 'var(--status-success)' }}
                >
                  Học ngay {placementResult.recommendedModuleId}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearPlacementResult();
                    setSessionOutcome(null);
                  }}
                  className="surface-card min-h-[44px] rounded-xl px-3 py-2 font-semibold"
                >
                  Xóa kết quả
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Beginner General Instructions & Equipment Checklist */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="surface-muted rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold">
              <ListChecks className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              <span>Checklist Chuẩn bị Thiết bị</span>
            </div>
            <ul className="space-y-2.5">
              {PLACEMENT_TEST.equipment_required.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm">
                  <input
                    id={`equip-${idx}`}
                    type="checkbox"
                    checked={Boolean(checkedEquipment[idx])}
                    onChange={() => setCheckedEquipment((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="mt-1 h-4 w-4 shrink-0 rounded accent-amber-700"
                  />
                  <label htmlFor={`equip-${idx}`} className="text-theme-secondary cursor-pointer">
                    {item}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="surface-muted flex flex-col justify-between rounded-2xl p-5">
            <div>
              <h3 className="mb-2 text-sm font-bold">Hướng dẫn cho Người mới hoàn toàn</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                {PLACEMENT_TEST.general_instructions_for_beginners}
              </p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowSanityChecks((prev) => !prev)}
                className="surface-card inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold hover:opacity-85"
              >
                <HelpCircle className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
                <span>
                  {showSanityChecks
                    ? 'Ẩn 3 bài Kiểm tra nhanh (Nhịp & Tai)'
                    : 'Mở 3 bài Kiểm tra nhanh (Nhịp & Tai)'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional Rhythm & Ear Sanity Checks */}
        {showSanityChecks && (
          <div
            className="mt-5 space-y-3 border-t pt-5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <p className="text-theme-muted text-xs">{PLACEMENT_TEST.purpose_plain_vietnamese}</p>
            <div className="grid gap-3 md:grid-cols-3">
              {PLACEMENT_TEST.rhythm_and_ear_sanity_checks.map((check) => {
                const isRevealed = Boolean(revealedSanityAnswers[check.check_id]);
                return (
                  <div
                    key={check.check_id}
                    className="surface-muted flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold">{check.title}</h4>
                      <p className="text-theme-muted text-[11px]">{check.purpose}</p>
                      <p className="text-theme-secondary text-xs leading-relaxed">{check.prompt}</p>

                      {check.check_id === 'SANITY_CHECK_2_PITCH_DIRECTION' && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {SANITY_PITCH_PAIRS.map((pair) => (
                            <button
                              key={pair.label}
                              type="button"
                              onClick={() => playPitchPair(pair.first, pair.second)}
                              className="surface-card inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold hover:opacity-80"
                            >
                              <Volume2 className="h-3 w-3" />
                              <span>{pair.label}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {(check.check_id === 'SANITY_CHECK_1_PULSE' ||
                        check.check_id === 'SANITY_CHECK_3_RHYTHM_SPLIT') && (
                        <button
                          type="button"
                          onClick={() => launchMetronomeAtBpm(76)}
                          className="surface-card inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-semibold"
                        >
                          <Play className="h-3 w-3" />
                          <span>Mở Metronome 76 BPM</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSanityAnswers((prev) => ({
                            ...prev,
                            [check.check_id]: !prev[check.check_id],
                          }))
                        }
                        className="text-xs font-semibold underline"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {isRevealed ? 'Ẩn đáp án & cách xếp lớp' : 'Xem đáp án & cách xếp lớp'}
                      </button>
                      {isRevealed && (
                        <p className="surface-card text-theme-secondary mt-2 rounded-xl p-3 text-xs leading-relaxed">
                          {check.self_check_answer_and_routing}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Stepper Navigation for Tests 1–5 */}
      <nav
        className="surface-card flex flex-wrap items-center gap-2 rounded-2xl p-3"
        aria-label="Các bước bài kiểm tra xếp lớp"
      >
        {tests.map((test, index) => {
          const isCurrent = index === activeStepIndex;
          return (
            <button
              key={test.test_id}
              type="button"
              onClick={() => setActiveStepIndex(index)}
              className="flex min-h-[52px] flex-1 min-w-[140px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors"
              style={
                isCurrent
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
              <div>
                <div className="font-mono-tabular text-[10px] font-bold uppercase opacity-80">
                  {test.test_id} • {test.pillar_tested}
                </div>
                <div className="line-clamp-1 text-xs font-bold">{test.title}</div>
              </div>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {test.estimated_minutes}p
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Test Content */}
      {currentTest && (
        <section className="surface-card rounded-3xl p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono-tabular rounded-lg px-2.5 py-0.5 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--accent-secondary-soft)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  {currentTest.test_id}
                </span>
                <span className="text-theme-muted text-xs font-medium">
                  Trụ cột: {currentTest.pillar_tested} • ~{currentTest.estimated_minutes} phút
                </span>
              </div>
              <h2 className="mt-1.5 text-2xl font-bold sm:text-3xl">{currentTest.title}</h2>
            </div>

            {currentTest.test_id === 'TEST_2' && (
              <button
                type="button"
                onClick={() => launchMetronomeAtBpm(76)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-secondary)' }}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Chạy Metronome 76 BPM</span>
              </button>
            )}
            {currentTest.test_id === 'TEST_3' && (
              <button
                type="button"
                onClick={() => launchMetronomeAtBpm(96)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-secondary)' }}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Chạy Metronome 96 BPM</span>
              </button>
            )}
            {currentTest.test_id === 'TEST_4' && (
              <div className="surface-muted flex items-center gap-2 rounded-xl px-3 py-1.5">
                <Timer className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <span className="font-mono-tabular text-sm font-bold">{sightReadSeconds}s</span>
                <button
                  type="button"
                  onClick={() => {
                    if (sightReadSeconds === 0) {
                      setSightReadSeconds(30);
                    }
                    setSightReadRunning((prev) => !prev);
                  }}
                  className="min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {sightReadRunning ? 'Tạm dừng' : 'Đếm 30s đọc lướt'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSightReadRunning(false);
                    setSightReadSeconds(30);
                  }}
                  className="surface-card flex min-h-[36px] items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold"
                  aria-label="Đặt lại 30 giây"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <p className="text-theme-secondary mb-5 text-sm leading-relaxed">
            {currentTest.task_description}
          </p>

          {/* TEST 1 INTERACTIVE 20-NOTE CHALLENGE */}
          {currentTest.test_id === 'TEST_1' && test1Data ? (
            <div className="space-y-5">
              {/* Mic Mode + Primer Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleMicMode()}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors"
                    style={
                      mic.state === 'listening'
                        ? {
                            backgroundColor: 'var(--status-success)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--accent-secondary-soft)',
                            color: 'var(--accent-secondary)',
                          }
                    }
                  >
                    {mic.state === 'listening' ? (
                      <>
                        <Mic className="h-4 w-4" />
                        <span>Đang nghe Đàn thật (Micro: Bật)</span>
                      </>
                    ) : (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>Bật Micro nghe Đàn thật</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTest1Primer((prev) => !prev)}
                    className="surface-muted min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    {showTest1Primer
                      ? 'Ẩn hướng dẫn đọc khuông nhạc'
                      : 'Xem hướng dẫn đọc khuông nhạc (cho người mới)'}
                  </button>
                </div>

                <div className="text-theme-muted text-xs">
                  Ngưỡng đạt: <strong className="text-theme-primary">Sai ≤ 3 nốt</strong> và{' '}
                  <strong className="text-theme-primary">≤ 2.0 giây/nốt</strong>
                </div>
              </div>

              {/* Mic Status & Fallback Banner */}
              {(mic.state === 'denied' || mic.state === 'unsupported') && (
                <div className="callout-warning rounded-2xl p-4 text-xs leading-relaxed">
                  <strong>Micro chưa sẵn sàng:</strong>{' '}
                  {mic.state === 'unsupported'
                    ? 'Trình duyệt hoặc giao thức file:// không hỗ trợ micro.'
                    : 'Bạn đã từ chối quyền micro.'}{' '}
                  Bạn có thể chạy{' '}
                  <code className="font-mono-tabular font-bold">start-piano.bat</code> (mở qua
                  localhost) để đàn thật qua micro, hoặc bấm trực tiếp trên bàn phím ảo bên dưới!
                </div>
              )}

              {mic.state === 'listening' && (
                <div className="callout-tip flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
                    <span>
                      <strong>Chế độ Đàn thật đang bật:</strong> Hãy đánh từng nốt trên đàn piano
                      của bạn (hoặc bấm phím ảo làm dự phòng).
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold">
                      Nghe thấy: {mic.lastNote ? `${mic.lastNote.pitch}` : '--'}
                    </span>
                    <div
                      className="h-2 w-20 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-75"
                        style={{
                          width: `${Math.min(100, Math.round(mic.level * 450))}%`,
                          backgroundColor: 'var(--accent-secondary)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {showTest1Primer && (
                <div className="surface-muted space-y-2 rounded-2xl p-5 text-sm leading-relaxed">
                  {test1Data.staff_and_clef_primer.map((line, idx) => (
                    <p key={idx} className="text-theme-secondary">
                      • {line}
                    </p>
                  ))}
                </div>
              )}

              {/* Idle state */}
              {test1Phase === 'idle' && (
                <div className="surface-muted flex flex-col items-center justify-center rounded-3xl p-8 text-center">
                  <Clock className="mb-3 h-10 w-10" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-xl font-bold">Thử thách 20 Nốt Nhạc (Khóa Sol & Khóa Fa)</h3>
                  <p className="text-theme-secondary mt-2 max-w-xl text-sm leading-relaxed">
                    Khi bạn bấm Bắt đầu, đồng hồ sẽ tự động chạy. Nhìn vị trí nốt trên khuông nhạc
                    và đánh đúng phím đàn trên đàn thật (nếu bật Micro) hoặc bấm phím tương ứng trên
                    bàn phím màn hình (G2–E5).
                  </p>
                  <button
                    type="button"
                    onClick={startTest1Challenge}
                    className="mt-5 flex min-h-[48px] items-center gap-2 rounded-2xl px-7 py-3 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Play className="h-4 w-4" />
                    <span>Bắt đầu Test 1 (20 Nốt)</span>
                  </button>
                </div>
              )}

              {/* Running state */}
              {test1Phase === 'running' && currentTest1Item && (
                <div className="space-y-4">
                  {/* Live Stopwatch & Progress */}
                  <div className="surface-muted flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
                    <div className="flex items-center gap-4">
                      <span className="font-mono-tabular text-sm font-bold">
                        Câu {test1ItemIndex + 1} / {test1Items.length}
                      </span>
                      <span className="text-theme-muted text-xs">
                        Đúng: {test1Attempts.filter((a) => a.isCorrect).length} /{' '}
                        {test1Attempts.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                        <span className="font-mono-tabular text-base font-bold">
                          {(test1ElapsedMs / 1000).toFixed(1)}s
                        </span>
                      </div>
                      <span className="font-mono-tabular text-theme-secondary text-xs">
                        TB:{' '}
                        {test1Attempts.length > 0
                          ? (test1ElapsedMs / 1000 / test1Attempts.length).toFixed(2)
                          : '0.00'}
                        s/nốt
                      </span>
                      <button
                        type="button"
                        onClick={startTest1Challenge}
                        className="surface-card flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1 text-xs font-semibold"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Làm lại</span>
                      </button>
                    </div>
                  </div>

                  {/* Prompt Card + Staff */}
                  <div className="grid items-center gap-4 md:grid-cols-2">
                    <StaffNotePreview item={currentTest1Item} />
                    <div className="surface-muted flex flex-col justify-between space-y-3 rounded-2xl p-5">
                      <div>
                        <span
                          className="rounded-lg px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: 'var(--accent-primary-soft)',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          {currentTest1Item.clef}
                        </span>
                        <h3 className="mt-2 text-lg font-bold">
                          Hãy đàn hoặc bấm phím đúng với vị trí trên khuông nhạc
                        </h3>
                        <p className="text-theme-secondary mt-1 text-sm">
                          {currentTest1Item.prompt_staff_position}
                        </p>
                      </div>

                      {test1Feedback && (
                        <div
                          className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                          style={
                            test1Feedback.status === 'correct'
                              ? {
                                  backgroundColor: 'var(--status-success-soft)',
                                  color: 'var(--status-success)',
                                }
                              : {
                                  backgroundColor: 'var(--status-danger-soft)',
                                  color: 'var(--status-danger)',
                                }
                          }
                        >
                          {test1Feedback.status === 'correct' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0" />
                          )}
                          <span>
                            {test1Feedback.status === 'correct'
                              ? `Chính xác! ${test1Feedback.expectedLabel}`
                              : `Chưa đúng (nhận ${test1Feedback.pitch}). Đáp án: ${test1Feedback.expectedLabel}`}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCurrentHint((prev) => !prev)}
                          className="surface-card min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        >
                          {showCurrentHint
                            ? 'Ẩn gợi ý vị trí phím'
                            : hasAttemptedCurrent
                              ? 'Xem gợi ý vị trí phím'
                              : 'Gợi ý vị trí phím (sau khi thử)'}
                        </button>
                      </div>
                      {showCurrentHint && (
                        <p className="surface-card text-theme-secondary rounded-xl p-3 text-xs leading-relaxed">
                          {currentTest1Item.keyboard_locator_vietnamese}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Interactive Piano Keyboard Fallback (F2..F5 covers G2..E5) */}
                  <div>
                    <div className="text-theme-muted mb-2 flex items-center justify-between text-xs">
                      <span>Bàn phím kiểm tra (F2 – F5) • Chấm vàng là Đô giữa (C4)</span>
                      <span>
                        {mic.state === 'listening'
                          ? 'Đang nghe Micro • Vẫn có thể bấm phím ảo'
                          : 'Bấm phím trực tiếp để trả lời'}
                      </span>
                    </div>
                    <PlayablePiano
                      startPitch="F2"
                      endPitch="F5"
                      showLabels={false}
                      highlightPitch="C4"
                      feedbackState={
                        test1Feedback
                          ? { pitch: test1Feedback.pitch, status: test1Feedback.status }
                          : null
                      }
                      onKeyPress={handleTest1PianoKey}
                      disabled={test1Locked}
                    />
                  </div>
                </div>
              )}

              {/* Finished state */}
              {test1Phase === 'finished' && (
                <div className="space-y-4">
                  <div className="surface-muted rounded-2xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-bold">Kết quả Test 1 (20 Nốt)</h3>
                        <p className="text-theme-secondary mt-1 text-sm">
                          Đúng{' '}
                          <strong className="font-mono-tabular">
                            {test1Metrics.correctCount}/20
                          </strong>{' '}
                          (Sai {test1Metrics.errorsCount} nốt) • Tổng thời gian:{' '}
                          <strong className="font-mono-tabular">
                            {test1Metrics.totalSeconds}s
                          </strong>{' '}
                          • Tốc độ trung bình:{' '}
                          <strong className="font-mono-tabular">
                            {test1Metrics.avgSeconds} giây/nốt
                          </strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={startTest1Challenge}
                          className="surface-card flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Thi lại Test 1</span>
                        </button>
                        {test1Metrics.passedToTest2 && (
                          <button
                            type="button"
                            onClick={() => setActiveStepIndex(1)}
                            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white"
                            style={{ backgroundColor: 'var(--status-success)' }}
                          >
                            <span>Đạt chuẩn! Sang Test 2</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {!test1Metrics.passedToTest2 && (
                      <div className="callout-warning mt-4 rounded-xl p-4 text-xs leading-relaxed">
                        {test1Metrics.isBorderlineM02
                          ? test1Data.scoring_and_routing_detail.borderline_guidance
                          : test1Data.scoring_and_routing_detail.route_if_fail}
                      </div>
                    )}
                  </div>

                  {/* Answer key breakdown */}
                  <details className="surface-muted rounded-2xl p-4">
                    <summary className="cursor-pointer text-xs font-bold">
                      Xem chi tiết đáp án 20 nốt & gợi ý vị trí phím
                    </summary>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {test1Attempts.map((attempt) => (
                        <div
                          key={attempt.item.item_number}
                          className="surface-card rounded-xl p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>
                              #{attempt.item.item_number} ({attempt.item.scientific_pitch} —{' '}
                              {attempt.item.expected_note_name_vi})
                            </span>
                            <span
                              style={{
                                color: attempt.isCorrect
                                  ? 'var(--status-success)'
                                  : 'var(--status-danger)',
                              }}
                            >
                              {attempt.isCorrect ? 'Đúng' : `Bấm ${attempt.selectedPitch}`}
                            </span>
                          </div>
                          <p className="text-theme-muted mt-1 text-[11px]">
                            {attempt.item.keyboard_locator_vietnamese}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              )}
            </div>
          ) : (
            /* TESTS 2–5 INTERACTIVE ASSESSMENT */
            <div className="space-y-5">
              <div className="surface-muted rounded-2xl p-5">
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider">
                  Các bước thực hiện
                </h3>
                <ol className="space-y-2 text-sm leading-relaxed">
                  {currentTest.beginner_instructions.map((step, idx) => (
                    <li key={idx} className="text-theme-secondary">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {currentTest.scoring_thresholds.pass_to_next && (
                  <div
                    className="rounded-2xl border p-4 text-xs"
                    style={{
                      backgroundColor: 'var(--status-success-soft)',
                      borderColor: 'var(--status-success)',
                    }}
                  >
                    <div
                      className="mb-1 text-sm font-bold"
                      style={{ color: 'var(--status-success)' }}
                    >
                      Tiêu chí ĐẠT để sang bước tiếp theo
                    </div>
                    <p className="text-theme-secondary leading-relaxed">
                      {currentTest.scoring_thresholds.pass_to_next}
                    </p>
                  </div>
                )}
                {currentTest.scoring_thresholds.fail_condition && (
                  <div className="callout-warning rounded-2xl p-4 text-xs">
                    <div
                      className="mb-1 text-sm font-bold"
                      style={{ color: 'var(--status-warning)' }}
                    >
                      Tiêu chí CHƯA ĐẠT (Xếp lớp tại đây)
                    </div>
                    <p className="text-theme-secondary leading-relaxed">
                      {currentTest.scoring_thresholds.fail_condition}
                    </p>
                  </div>
                )}
                {currentTest.scoring_thresholds.route_stage_3 && (
                  <div className="callout-warning rounded-2xl p-4 text-xs">
                    <div
                      className="mb-1 text-sm font-bold"
                      style={{ color: 'var(--status-warning)' }}
                    >
                      Xếp vào Giai đoạn 3 (M12)
                    </div>
                    <p className="text-theme-secondary leading-relaxed">
                      {currentTest.scoring_thresholds.route_stage_3}
                    </p>
                  </div>
                )}
                {currentTest.scoring_thresholds.route_stage_4 && (
                  <div
                    className="rounded-2xl border p-4 text-xs"
                    style={{
                      backgroundColor: 'var(--status-success-soft)',
                      borderColor: 'var(--status-success)',
                    }}
                  >
                    <div
                      className="mb-1 text-sm font-bold"
                      style={{ color: 'var(--status-success)' }}
                    >
                      Xếp vào Giai đoạn 4 (M16)
                    </div>
                    <p className="text-theme-secondary leading-relaxed">
                      {currentTest.scoring_thresholds.route_stage_4}
                    </p>
                  </div>
                )}
              </div>

              {/* Routing Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {currentTest.routing_rules.on_fail && (
                  <button
                    type="button"
                    onClick={() => {
                      const failRule = currentTest.routing_rules.on_fail!;
                      finalizePlacementRoute({
                        recommendedStage: failRule.target_stage,
                        recommendedModuleId: failRule.target_module,
                        reason: failRule.reason,
                        highestTestPassed: activeStepIndex,
                      });
                    }}
                    className="min-h-[44px] rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: 'var(--status-warning-soft)',
                      borderColor: 'var(--status-warning)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    Chưa đạt ngưỡng → Xếp vào {currentTest.routing_rules.on_fail.target_module} (
                    {currentTest.routing_rules.on_fail.target_stage})
                  </button>
                )}

                {currentTest.routing_rules.on_pass && activeStepIndex + 1 < tests.length && (
                  <button
                    type="button"
                    onClick={() => setActiveStepIndex((prev) => prev + 1)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                    style={{ backgroundColor: 'var(--status-success)' }}
                  >
                    <span>Đạt ngưỡng → Sang {currentTest.routing_rules.on_pass.next_test}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                {currentTest.routing_rules.on_muscle_memory_only && (
                  <button
                    type="button"
                    onClick={() => {
                      const rule = currentTest.routing_rules.on_muscle_memory_only!;
                      finalizePlacementRoute({
                        recommendedStage: rule.target_stage,
                        recommendedModuleId: rule.target_module,
                        reason: rule.reason,
                        highestTestPassed: 4,
                      });
                    }}
                    className="min-h-[44px] rounded-xl border px-4 py-2.5 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--status-warning-soft)',
                      borderColor: 'var(--status-warning)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    Trí nhớ tay (chưa phân tích) → Bắt đầu từ{' '}
                    {currentTest.routing_rules.on_muscle_memory_only.target_module}
                  </button>
                )}

                {currentTest.routing_rules.on_full_mastery && (
                  <button
                    type="button"
                    onClick={() => {
                      const rule = currentTest.routing_rules.on_full_mastery!;
                      finalizePlacementRoute({
                        recommendedStage: rule.target_stage,
                        recommendedModuleId: rule.target_module,
                        reason: rule.reason,
                        highestTestPassed: 5,
                      });
                    }}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                    style={{ backgroundColor: 'var(--status-success)' }}
                  >
                    <Award className="h-4 w-4" />
                    <span>
                      Đạt toàn diện → Vào thẳng{' '}
                      {currentTest.routing_rules.on_full_mastery.target_module}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Final Routing CTA Banner */}
      {sessionOutcome && (
        <section
          className="surface-elevated rounded-3xl border-2 p-6 sm:p-7"
          style={{
            borderColor: 'var(--accent-primary)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Lộ trình Xuất phát Đề xuất
                </span>
              </div>
              <h3 className="text-2xl font-bold">
                Module {sessionOutcome.recommendedModuleId} ({sessionOutcome.recommendedStage})
              </h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                {sessionOutcome.reason}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModule(sessionOutcome.recommendedModuleId)}
              className="flex min-h-[48px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span>Bắt đầu học tại Module này</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
