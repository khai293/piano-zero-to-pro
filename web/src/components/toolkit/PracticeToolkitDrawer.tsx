import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Keyboard,
  Mic,
  MicOff,
  Minus,
  Pause,
  Piano,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { useMicListener } from '../../hooks/useMicListener';
import { useAppStore } from '../../state/useAppStore';
import {
  clampBpm,
  createMetronome,
  getBeatsPerMeasure,
  playNote,
  type MetronomeEngine,
  type TimeSignature,
} from '../../utils/audio';
import { PlayablePiano } from './PlayablePiano';

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];
const PRACTICE_LIMIT_SECONDS = 10 * 60;
const MANDATORY_REST_SECONDS = 2 * 60;

function formatMmSs(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getTuningFeedback(cents: number): {
  label: string;
  colorVar: string;
} {
  const abs = Math.abs(cents);
  if (abs <= 10) {
    return { label: 'Chuẩn cao độ ✓', colorVar: 'var(--status-success)' };
  }
  if (abs <= 25) {
    return {
      label: cents > 0 ? `Hơi cao (+${cents}¢)` : `Hơi thấp (${cents}¢)`,
      colorVar: 'var(--status-warning)',
    };
  }
  return {
    label: cents > 0 ? `Cao rõ (+${cents}¢)` : `Thấp rõ (${cents}¢)`,
    colorVar: 'var(--status-danger)',
  };
}

/**
 * Floating Practice Toolkit drawer housing the Metronome (with 3x +5/-5 BPM rule),
 * Live Microphone Tuner ("Máy lên dây / Nghe nốt"), playable C3–C6 piano,
 * and 10-minute anti-injury mandatory rest countdown timer.
 */
export function PracticeToolkitDrawer() {
  const { toolkitOpen, setToolkitOpen, toolkitTargetBpm, tutorSettings, updateTutorSettings } =
    useAppStore();

  // Metronome state
  const metronomeRef = useRef<MetronomeEngine | null>(null);
  const [bpm, setBpm] = useState<number>(toolkitTargetBpm);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [isMetronomeRunning, setIsMetronomeRunning] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  // 3x Rule (+5 / -5 BPM) state
  const [cleanStreak, setCleanStreak] = useState<number>(0);
  const [stumbleStreak, setStumbleStreak] = useState<number>(0);
  const [ruleFeedback, setRuleFeedback] = useState<string>('');
  const tapTimestampsRef = useRef<number[]>([]);

  // Mini Piano state
  const [showPianoLabels, setShowPianoLabels] = useState<boolean>(true);
  const [enableKeyboardShortcuts, setEnableKeyboardShortcuts] = useState<boolean>(true);

  // 10-Minute Anti-Injury Rest Timer state
  const [timerMode, setTimerMode] = useState<'practice' | 'rest'>('practice');
  const [secondsLeft, setSecondsLeft] = useState<number>(PRACTICE_LIMIT_SECONDS);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [restAlertActive, setRestAlertActive] = useState<boolean>(false);

  // Live Mic Tuner ("Máy lên dây / Nghe nốt")
  const mic = useMicListener({ minClarity: 0.82, minRms: 0.012, minNoteMs: 90 });
  const [tunerCalibrationMsg, setTunerCalibrationMsg] = useState<string>('');

  // Initialize MetronomeEngine once and clean up on unmount
  useEffect(() => {
    const engine = createMetronome();
    metronomeRef.current = engine;
    const unsubscribe = engine.onBeat((beat) => {
      setCurrentBeat(beat);
    });
    return () => {
      unsubscribe();
      engine.dispose();
      metronomeRef.current = null;
    };
  }, []);

  // Sync external BPM launch requests from Modules or Placement Test
  useEffect(() => {
    setBpm(toolkitTargetBpm);
    metronomeRef.current?.setBpm(toolkitTargetBpm);
  }, [toolkitTargetBpm]);

  // Sync saved tuning offset into mic listener
  useEffect(() => {
    mic.setTuningOffsetCents(tutorSettings.micTuningOffsetCents);
  }, [mic, tutorSettings.micTuningOffsetCents]);

  // Stop microphone automatically when drawer closes
  useEffect(() => {
    if (!toolkitOpen && mic.state === 'listening') {
      mic.stop();
    }
  }, [mic, toolkitOpen]);

  // Countdown tick for the 10-minute anti-injury rest timer
  useEffect(() => {
    if (!timerRunning) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playNote('C5', 0.28, 0.65);
          window.setTimeout(() => playNote('G5', 0.45, 0.7), 220);
          if (timerMode === 'practice') {
            setRestAlertActive(true);
          } else {
            setRestAlertActive(false);
            setTimerMode('practice');
            return PRACTICE_LIMIT_SECONDS;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [timerRunning, timerMode]);

  const applyBpm = useCallback((nextBpm: number) => {
    const clamped = clampBpm(nextBpm);
    setBpm(clamped);
    metronomeRef.current?.setBpm(clamped);
  }, []);

  const handleToggleMetronome = useCallback(() => {
    const engine = metronomeRef.current;
    if (!engine) {
      return;
    }
    if (engine.isRunning()) {
      engine.stop();
      setIsMetronomeRunning(false);
      setCurrentBeat(0);
    } else {
      engine.setBpm(bpm);
      engine.setTimeSignature(timeSignature);
      engine.start();
      setIsMetronomeRunning(true);
    }
  }, [bpm, timeSignature]);

  const handleTimeSignatureChange = useCallback((nextTs: TimeSignature) => {
    setTimeSignature(nextTs);
    setCurrentBeat(0);
    metronomeRef.current?.setTimeSignature(nextTs);
  }, []);

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2000);
    const updated = [...recent, now].slice(-5);
    tapTimestampsRef.current = updated;
    if (updated.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < updated.length; i += 1) {
        intervals.push(updated[i] - updated[i - 1]);
      }
      const avgMs = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
      if (avgMs > 0) {
        applyBpm(Math.round(60000 / avgMs));
      }
    }
  }, [applyBpm]);

  const handleCleanPass = useCallback(() => {
    setStumbleStreak(0);
    if (cleanStreak + 1 >= 3) {
      const nextBpm = clampBpm(bpm + 5);
      applyBpm(nextBpm);
      setCleanStreak(0);
      setRuleFeedback(`Đạt 3/3 lần chuẩn! Đã tăng +5 BPM lên ${nextBpm} BPM.`);
    } else {
      const nextCount = cleanStreak + 1;
      setCleanStreak(nextCount);
      setRuleFeedback(`Chuỗi sạch ${nextCount}/3 — Giữ nguyên ${bpm} BPM, đánh thêm lần nữa.`);
    }
  }, [applyBpm, bpm, cleanStreak]);

  const handleStumblePass = useCallback(
    (immediateDouble = false) => {
      setCleanStreak(0);
      if (immediateDouble || stumbleStreak + 1 >= 2) {
        const nextBpm = clampBpm(bpm - 5);
        applyBpm(nextBpm);
        setStumbleStreak(0);
        setRuleFeedback(`Vấp 2 lần liên tiếp — Hạ -5 BPM về ${nextBpm} BPM để củng cố.`);
      } else {
        setStumbleStreak(1);
        setRuleFeedback('Đã ghi nhận vấp 1/2 lần. Nếu vấp thêm 1 lần nữa sẽ tự hạ -5 BPM.');
      }
    },
    [applyBpm, bpm, stumbleStreak],
  );

  const handleStartRestPeriod = useCallback(() => {
    setTimerMode('rest');
    setRestAlertActive(false);
    setSecondsLeft(MANDATORY_REST_SECONDS);
    setTimerRunning(true);
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerMode('practice');
    setRestAlertActive(false);
    setSecondsLeft(PRACTICE_LIMIT_SECONDS);
  }, []);

  const handleToggleTunerMic = useCallback(async () => {
    setTunerCalibrationMsg('');
    if (mic.state === 'listening') {
      mic.stop();
    } else {
      await mic.start();
    }
  }, [mic]);

  const handleCalibrateA4 = useCallback(() => {
    if (!mic.lastNote) {
      setTunerCalibrationMsg('Hãy bấm phím La (A4) trên đàn trước rồi nhấn hiệu chỉnh.');
      return;
    }
    const nextOffset = Math.max(-100, Math.min(100, -mic.lastNote.cents));
    updateTutorSettings({ micTuningOffsetCents: nextOffset });
    mic.setTuningOffsetCents(nextOffset);
    setTunerCalibrationMsg(
      `Đã lưu độ lệch tuning: ${nextOffset > 0 ? `+${nextOffset}` : nextOffset} cents.`,
    );
  }, [mic, updateTutorSettings]);

  const beatsPerMeasure = getBeatsPerMeasure(timeSignature);
  const clampedCents = mic.lastNote ? Math.max(-50, Math.min(50, mic.lastNote.cents)) : 0;
  const meterPercent = ((clampedCents + 50) / 100) * 100;
  const tuningFeedback = mic.lastNote ? getTuningFeedback(mic.lastNote.cents) : null;

  return (
    <>
      {!toolkitOpen && (
        <button
          type="button"
          onClick={() => setToolkitOpen(true)}
          className="touch-target fixed right-5 bottom-5 z-40 flex items-center gap-2.5 rounded-full border px-4 py-3 text-sm font-semibold shadow-lg transition-transform hover:scale-[1.02]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            borderColor: 'var(--accent-primary-hover)',
            color: '#ffffff',
          }}
          aria-label="Mở Hộp công cụ Thực hành"
        >
          <Piano className="h-4 w-4" />
          <span>Hộp công cụ Tập đàn</span>
          <span className="font-mono-tabular rounded-full bg-black/20 px-2.5 py-0.5 text-xs">
            {bpm} BPM
          </span>
          {timerRunning && (
            <span className="font-mono-tabular rounded-full bg-white/20 px-2 py-0.5 text-xs">
              {formatMmSs(secondsLeft)}
            </span>
          )}
        </button>
      )}

      {toolkitOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Hộp công cụ Thực hành Piano"
        >
          <div
            className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="sticky top-0 z-20 flex items-center justify-between border-b px-6 py-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Hộp công cụ Thực hành</h2>
                  <p className="text-theme-muted text-xs">
                    Metronome Luật 3x • Máy lên dây / Nghe nốt • Đàn Piano • Nghỉ tay 10 phút
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToolkitOpen(false)}
                className="surface-muted touch-target flex items-center justify-center rounded-xl p-2.5 transition-colors hover:opacity-80"
                aria-label="Đóng hộp công cụ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Section 1: Metronome & 3x Rule */}
              <section className="surface-card rounded-3xl p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">Máy đếm nhịp & Luật 3x (+5 / -5 BPM)</h3>
                    <p className="text-theme-muted text-xs">
                      Đạt 3 lần liên tiếp không vấp → tăng +5 BPM. Vấp 2 lần → hạ -5 BPM.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {TIME_SIGNATURES.map((ts) => (
                      <button
                        key={ts}
                        type="button"
                        onClick={() => handleTimeSignatureChange(ts)}
                        className="font-mono-tabular min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                        style={
                          timeSignature === ts
                            ? {
                                backgroundColor: 'var(--accent-secondary)',
                                borderColor: 'var(--accent-secondary)',
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface-muted)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        {ts}
                      </button>
                    ))}
                  </div>
                </div>

                {/* BPM Controls + Visual Beat LEDs */}
                <div className="surface-muted mb-4 rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => applyBpm(bpm - 5)}
                        className="surface-card flex h-11 w-14 items-center justify-center rounded-xl text-sm font-bold hover:opacity-80"
                        aria-label="Giảm 5 BPM"
                      >
                        <Minus className="mr-0.5 h-3.5 w-3.5" />5
                      </button>
                      <div className="min-w-[96px] text-center">
                        <div className="font-mono-tabular text-3xl font-bold leading-none">
                          {bpm}
                        </div>
                        <div className="text-theme-muted mt-1 text-[11px] font-medium uppercase tracking-wider">
                          BPM
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyBpm(bpm + 5)}
                        className="surface-card flex h-11 w-14 items-center justify-center rounded-xl text-sm font-bold hover:opacity-80"
                        aria-label="Tăng 5 BPM"
                      >
                        <Plus className="mr-0.5 h-3.5 w-3.5" />5
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTapTempo}
                        className="surface-card min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold hover:opacity-80"
                      >
                        Gõ nhịp (Tap)
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleMetronome}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: isMetronomeRunning
                            ? 'var(--status-danger)'
                            : 'var(--accent-primary)',
                        }}
                      >
                        {isMetronomeRunning ? (
                          <>
                            <Pause className="h-4 w-4" />
                            <span>Dừng</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            <span>Bắt đầu</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <input
                      type="range"
                      min={40}
                      max={220}
                      value={bpm}
                      onChange={(e) => applyBpm(Number(e.target.value))}
                      className="w-full accent-amber-700"
                      aria-label="Thanh trượt tốc độ BPM"
                    />
                    <div className="text-theme-muted font-mono-tabular mt-1 flex justify-between text-[11px]">
                      <span>40 BPM (Rất chậm)</span>
                      <span>120 BPM</span>
                      <span>220 BPM</span>
                    </div>
                  </div>

                  {/* Beat LEDs */}
                  <div className="mt-4 flex items-center justify-center gap-3.5">
                    {Array.from({ length: beatsPerMeasure }, (_, idx) => {
                      const beatNum = idx + 1;
                      const isActive = isMetronomeRunning && currentBeat === beatNum;
                      const isBeatOne = beatNum === 1;
                      return (
                        <div key={beatNum} className="flex flex-col items-center gap-1">
                          <span
                            className={`h-4 w-4 rounded-full border transition-transform ${
                              isActive ? 'scale-125' : 'scale-100 opacity-45'
                            }`}
                            style={{
                              backgroundColor: isActive
                                ? isBeatOne
                                  ? 'var(--accent-primary)'
                                  : 'var(--accent-secondary)'
                                : 'var(--border-strong)',
                              borderColor: isBeatOne
                                ? 'var(--accent-primary)'
                                : 'var(--border-strong)',
                            }}
                          />
                          <span className="font-mono-tabular text-theme-muted text-[10px]">
                            {beatNum}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3x Rule Streak Buttons */}
                <div
                  className="rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Bộ đếm Luật 3x (+5 BPM)
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3].map((step) => {
                        const filled = cleanStreak >= step;
                        return (
                          <button
                            key={step}
                            type="button"
                            onClick={handleCleanPass}
                            className="min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors"
                            style={
                              filled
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
                            Lần {step}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCleanPass}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--status-success-soft)',
                        borderColor: 'var(--status-success)',
                        color: 'var(--status-success)',
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Đạt 1 lần sạch ({cleanStreak}/3 → +5 BPM)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStumblePass(false)}
                      className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--status-warning-soft)',
                        borderColor: 'var(--status-warning)',
                        color: 'var(--status-warning)',
                      }}
                    >
                      Vấp 1 lần ({stumbleStreak}/2)
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStumblePass(true)}
                      className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--status-danger-soft)',
                        borderColor: 'var(--status-danger)',
                        color: 'var(--status-danger)',
                      }}
                    >
                      Vấp 2 lần → -5 BPM
                    </button>
                  </div>

                  {ruleFeedback && (
                    <p className="text-theme-secondary mt-2.5 text-xs font-medium">
                      {ruleFeedback}
                    </p>
                  )}
                </div>
              </section>

              {/* Section 2: Live Microphone Tuner ("Máy lên dây / Nghe nốt") */}
              <section className="surface-card rounded-3xl p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Radio className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
                    <div>
                      <h3 className="text-lg font-bold">Máy lên dây / Nghe nốt (Micro)</h3>
                      <p className="text-theme-muted text-xs">
                        Đánh một nốt trên đàn piano thật để kiểm tra tên nốt và độ lệch cao độ
                        (cents).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleTunerMic()}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor:
                        mic.state === 'listening'
                          ? 'var(--status-danger)'
                          : 'var(--accent-secondary)',
                    }}
                  >
                    {mic.state === 'listening' ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>Tắt Micro</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        <span>
                          {mic.state === 'requesting' ? 'Đang xin quyền...' : 'Bật Micro Nghe nốt'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {(mic.state === 'denied' || mic.state === 'unsupported') && (
                  <div className="callout-warning mb-4 rounded-2xl p-3.5 text-xs leading-relaxed">
                    <strong>Không thể truy cập micro:</strong>{' '}
                    {mic.state === 'unsupported'
                      ? 'Trình duyệt hiện tại chưa hỗ trợ Web Audio getUserMedia hoặc đang mở qua file://.'
                      : 'Quyền micro bị từ chối.'}{' '}
                    Hãy chạy <code className="font-mono-tabular font-bold">start-piano.bat</code>{' '}
                    (mở qua localhost) hoặc cấp quyền micro cho trình duyệt.
                  </div>
                )}

                <div className="surface-muted space-y-4 rounded-2xl p-4">
                  {/* Live Note & Frequency Readout */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-baseline gap-3">
                      <span
                        className="font-mono-tabular text-4xl font-bold"
                        style={{
                          color: mic.lastNote ? 'var(--text-primary)' : 'var(--text-muted)',
                        }}
                      >
                        {mic.lastNote ? mic.lastNote.pitch : '--'}
                      </span>
                      <div className="text-theme-muted font-mono-tabular text-xs">
                        <div>
                          {mic.lastNote ? `${mic.lastNote.frequency.toFixed(1)} Hz` : '0.0 Hz'}
                        </div>
                        <div>
                          {mic.lastNote
                            ? `Độ rõ: ${Math.round(mic.lastNote.clarity * 100)}%`
                            : 'Chờ tín hiệu âm thanh'}
                        </div>
                      </div>
                    </div>

                    {tuningFeedback && (
                      <span
                        className="font-mono-tabular rounded-full px-3 py-1 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: tuningFeedback.colorVar,
                        }}
                      >
                        {tuningFeedback.label}
                      </span>
                    )}
                  </div>

                  {/* Cents Meter (-50 to +50) */}
                  <div>
                    <div className="text-theme-muted font-mono-tabular mb-1 flex justify-between text-[11px]">
                      <span>-50¢ (Thấp)</span>
                      <span>0¢ (Chuẩn)</span>
                      <span>+50¢ (Cao)</span>
                    </div>
                    <div
                      className="relative h-3.5 w-full overflow-hidden rounded-full border"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      aria-label="Thước đo độ lệch cents"
                    >
                      <div
                        className="absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2"
                        style={{ backgroundColor: 'var(--status-success)' }}
                      />
                      <div
                        className="absolute top-0.5 bottom-0.5 w-3 -translate-x-1/2 rounded-full transition-all duration-100"
                        style={{
                          left: `${meterPercent}%`,
                          backgroundColor: tuningFeedback
                            ? tuningFeedback.colorVar
                            : 'var(--border-strong)',
                        }}
                      />
                    </div>
                  </div>

                  {/* RMS Level Bar & A4 Calibration */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-1 items-center gap-2 min-w-[160px]">
                      <span className="text-theme-muted text-[11px] font-semibold">Âm lượng:</span>
                      <div
                        className="h-2 flex-1 overflow-hidden rounded-full"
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

                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-theme-muted text-[11px]">
                        Offset: {tutorSettings.micTuningOffsetCents}¢
                      </span>
                      <button
                        type="button"
                        onClick={handleCalibrateA4}
                        className="surface-card min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold hover:opacity-80"
                      >
                        Hiệu chỉnh theo nốt đang nghe
                      </button>
                    </div>
                  </div>

                  {tunerCalibrationMsg && (
                    <p className="text-theme-secondary text-xs font-medium">
                      {tunerCalibrationMsg}
                    </p>
                  )}
                </div>
              </section>

              {/* Section 3: Playable Mini Piano (C3–C6) */}
              <section className="surface-card rounded-3xl p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
                    <div>
                      <h3 className="text-lg font-bold">Đàn Piano Mini (C3 – C6)</h3>
                      <p className="text-theme-muted text-xs">
                        Bấm phím đàn trực tiếp hoặc dùng bàn phím máy tính (hàng phím A–K cho quãng
                        C4–C5).
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPianoLabels((prev) => !prev)}
                      className="surface-muted min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      {showPianoLabels ? 'Ẩn tên nốt' : 'Hiện tên nốt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnableKeyboardShortcuts((prev) => !prev)}
                      className="surface-muted flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      <Keyboard className="h-3.5 w-3.5" />
                      <span>{enableKeyboardShortcuts ? 'Phím tắt: Bật' : 'Phím tắt: Tắt'}</span>
                    </button>
                  </div>
                </div>

                <PlayablePiano
                  startPitch="C3"
                  endPitch="C6"
                  showLabels={showPianoLabels}
                  showShortcuts={enableKeyboardShortcuts}
                  enableKeyboardInput={enableKeyboardShortcuts}
                  compact
                />
              </section>

              {/* Section 4: 10-Minute Anti-Injury Rest Timer */}
              <section className="surface-card rounded-3xl p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Timer className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
                    <div>
                      <h3 className="text-lg font-bold">
                        Đồng hồ Phòng Chấn thương (Chu kỳ 10 phút)
                      </h3>
                      <p className="text-theme-muted text-xs">
                        Sau mỗi 10 phút tập tốc độ hoặc giãn ngón, bắt buộc nghỉ thả lỏng tay 2
                        phút.
                      </p>
                    </div>
                  </div>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-semibold"
                    style={
                      timerMode === 'rest'
                        ? {
                            backgroundColor: 'var(--status-success-soft)',
                            color: 'var(--status-success)',
                          }
                        : {
                            backgroundColor: 'var(--accent-secondary-soft)',
                            color: 'var(--accent-secondary)',
                          }
                    }
                  >
                    {timerMode === 'rest' ? 'Đang nghỉ 2 phút' : 'Đang tính giờ tập 10 phút'}
                  </span>
                </div>

                {restAlertActive && (
                  <div
                    className="callout-safety mb-4 flex flex-col gap-2 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                    role="alert"
                  >
                    <div
                      className="flex items-start gap-2"
                      style={{ color: 'var(--status-danger)' }}
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="text-xs font-semibold">
                        Đã tập đủ 10 phút! Hãy buông tay khỏi phím đàn, thả lỏng vai và nghỉ bắt
                        buộc 2 phút để bảo vệ gân cổ tay.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartRestPeriod}
                      className="min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--status-danger)' }}
                    >
                      Bắt đầu nghỉ 2 phút
                    </button>
                  </div>
                )}

                <div className="surface-muted flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <Clock className="text-theme-muted h-5 w-5" />
                    <span className="font-mono-tabular text-3xl font-bold">
                      {formatMmSs(secondsLeft)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((prev) => !prev)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                      style={{
                        backgroundColor: timerRunning
                          ? 'var(--status-warning)'
                          : 'var(--accent-secondary)',
                      }}
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Tạm dừng</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Bắt đầu đếm</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleStartRestPeriod}
                      className="surface-card min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold hover:opacity-80"
                    >
                      Nghỉ 2 phút ngay
                    </button>
                    <button
                      type="button"
                      onClick={handleResetTimer}
                      className="surface-card flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold hover:opacity-80"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Đặt lại 10:00</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
