import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Hand as HandIcon,
  Headphones,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createSequenceMatcher,
  matchChord,
  type SequenceMatcher,
  type SequenceProgress,
} from '../../audio/listener';
import { getModuleById } from '../../data/curriculumLoader';
import { useMicListener } from '../../hooks/useMicListener';
import { useAppStore } from '../../state/useAppStore';
import type { ModuleId } from '../../types/curriculum';
import type { LessonStep, ModuleLessonFile, NoteEvent, TutorLesson } from '../../types/lesson';
import {
  createMetronome,
  getBeatsPerMeasure,
  parseScientificPitch,
  playNote,
  type TimeSignature,
} from '../../utils/audio';
import { cancelSpeech } from '../../utils/speech';
import { Illustration } from '../visuals/Illustration';
import { KeyboardDiagram } from '../visuals/KeyboardDiagram';
import { StaffView } from '../visuals/StaffView';
import { TutorBubble } from './TutorBubble';

export interface LessonPlayerProps {
  moduleId?: ModuleId;
  lessonId?: string | null;
  lessonFile?: ModuleLessonFile;
  getLessonsForModule?: (moduleId: ModuleId) => ModuleLessonFile | undefined;
  onBackToModule?: () => void;
}

function computePitchRange(pitches: string[]): { startPitch: string; endPitch: string } {
  let minMidi = parseScientificPitch('C3')?.midi ?? 48;
  let maxMidi = parseScientificPitch('C5')?.midi ?? 72;

  for (const pitch of pitches) {
    const parsed = parseScientificPitch(pitch);
    if (parsed) {
      if (parsed.midi < minMidi) {
        minMidi = parsed.midi;
      }
      if (parsed.midi > maxMidi) {
        maxMidi = parsed.midi;
      }
    }
  }

  const startOctave = Math.max(2, Math.floor(minMidi / 12) - 1);
  const endOctave = Math.min(7, Math.floor(maxMidi / 12) - 1 + (maxMidi % 12 === 0 ? 0 : 1));
  return {
    startPitch: `C${startOctave}`,
    endPitch: `C${Math.max(startOctave + 1, endOctave)}`,
  };
}

function pitchClassToPreviewPitch(pitchClass: string): string {
  const cleaned = pitchClass.trim();
  if (/\d$/.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned}4`;
}

function toValidTimeSignature(ts?: string): TimeSignature {
  if (ts === '2/4' || ts === '3/4' || ts === '4/4' || ts === '6/8') {
    return ts;
  }
  return '4/4';
}

function MicStatusBanner({ state }: { state: string }) {
  if (state !== 'denied' && state !== 'unsupported') {
    return null;
  }
  return (
    <div
      className="flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed"
      style={{
        backgroundColor: 'var(--status-warning-soft)',
        borderColor: 'var(--status-warning)',
        color: 'var(--text-primary)',
      }}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--status-warning)' }} />
      <div>
        <p className="font-semibold">
          {state === 'denied'
            ? 'Quyền micro đang bị chặn trên trình duyệt.'
            : 'Trình duyệt hoặc chế độ mở tệp hiện tại chưa hỗ trợ micro.'}
        </p>
        <p className="mt-0.5 text-theme-secondary">
          Để dùng tính năng nghe đàn thật, hãy mở ứng dụng qua{' '}
          <code className="font-mono-tabular font-semibold">start-piano.bat</code> (chạy trên{' '}
          <code className="font-mono-tabular">localhost</code>). Hiện tại bạn vẫn có thể học tiếp
          bằng nút <strong>&ldquo;Mình đã đàn đúng ✓&rdquo;</strong> bên dưới!
        </p>
      </div>
    </div>
  );
}

export function LessonPlayer({
  moduleId,
  lessonId,
  lessonFile,
  getLessonsForModule,
  onBackToModule,
}: LessonPlayerProps) {
  const {
    selectedModuleId,
    selectedLessonId,
    lessonProgress,
    tutorSettings,
    updateTutorSettings,
    markStepCompleted,
    completeLesson,
    logPracticeSession,
    launchMetronomeAtBpm,
    openLesson,
    openModule,
  } = useAppStore();

  const activeModuleId = moduleId ?? selectedModuleId;
  const activeLessonFile = lessonFile ?? getLessonsForModule?.(activeModuleId);
  const activeModuleMeta = getModuleById(activeModuleId);

  const activeLesson: TutorLesson | undefined = useMemo(() => {
    if (!activeLessonFile || activeLessonFile.lessons.length === 0) {
      return undefined;
    }
    const targetId = lessonId ?? selectedLessonId;
    if (targetId) {
      const found = activeLessonFile.lessons.find((l) => l.lesson_id === targetId);
      if (found) {
        return found;
      }
    }
    return activeLessonFile.lessons[0];
  }, [activeLessonFile, lessonId, selectedLessonId]);

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [celebrating, setCelebrating] = useState<boolean>(false);
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);

  // Demo playback state
  const [isPlayingDemo, setIsPlayingDemo] = useState<boolean>(false);
  const [demoActiveKeys, setDemoActiveKeys] = useState<string[]>([]);
  const [staffDemoIdx, setStaffDemoIdx] = useState<number | null>(null);
  const [showStaffNames, setShowStaffNames] = useState<boolean>(true);
  const demoTimersRef = useRef<number[]>([]);

  // Posture check state
  const [checkedPostureItems, setCheckedPostureItems] = useState<Record<number, boolean>>({});

  // Play notes / Play chord state
  const mic = useMicListener({ minClarity: 0.78, minRms: 0.012, minNoteMs: 140 });
  const matcherRef = useRef<SequenceMatcher | null>(null);
  const [seqProgress, setSeqProgress] = useState<SequenceProgress>({
    index: 0,
    done: false,
    correctCount: 0,
    wrongCount: 0,
  });
  const [burstMisses, setBurstMisses] = useState<number>(0);
  const [detectedStatus, setDetectedStatus] = useState<'correct' | 'wrong' | 'neutral'>('neutral');
  const [chordMatched, setChordMatched] = useState<boolean>(false);
  const [chordScore, setChordScore] = useState<number>(0);
  const [manualVerified, setManualVerified] = useState<boolean>(false);

  // Rhythm tap state
  const [rhythmRunning, setRhythmRunning] = useState<boolean>(false);
  const [rhythmBeat, setRhythmBeat] = useState<number>(0);
  const [rhythmTaps, setRhythmTaps] = useState<Array<{ hit: boolean; deltaMs: number }>>([]);
  const [rhythmStatusMsg, setRhythmStatusMsg] = useState<string>('');
  const rhythmTargetsRef = useRef<number[]>([]);
  const rhythmMatchedSetRef = useRef<Set<number>>(new Set());
  const rhythmMetronomeRef = useRef<ReturnType<typeof createMetronome> | null>(null);

  // Quiz state
  const [quizSelectedIdx, setQuizSelectedIdx] = useState<number | null>(null);

  // Timer practice state
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Reflect state
  const [selfRating, setSelfRating] = useState<number>(4);
  const [reflectNotes, setReflectNotes] = useState<string>('');

  const clearDemoTimers = useCallback(() => {
    for (const id of demoTimersRef.current) {
      window.clearTimeout(id);
    }
    demoTimersRef.current = [];
    setIsPlayingDemo(false);
    setDemoActiveKeys([]);
    setStaffDemoIdx(null);
  }, []);

  const stopRhythmEngine = useCallback(() => {
    if (rhythmMetronomeRef.current) {
      rhythmMetronomeRef.current.dispose();
      rhythmMetronomeRef.current = null;
    }
    setRhythmRunning(false);
    setRhythmBeat(0);
  }, []);

  // Reset step-local state whenever lesson changes
  useEffect(() => {
    setStepIndex(0);
    setCelebrating(false);
  }, [activeLesson?.lesson_id]);

  // Sync mic tuning offset
  useEffect(() => {
    mic.setTuningOffsetCents(tutorSettings.micTuningOffsetCents);
  }, [mic, tutorSettings.micTuningOffsetCents]);

  const currentStep: LessonStep | undefined = activeLesson?.steps[stepIndex];

  // Reset per-step interactive state when moving between steps
  useEffect(() => {
    clearDemoTimers();
    stopRhythmEngine();
    setCheckedPostureItems({});
    setBurstMisses(0);
    setDetectedStatus('neutral');
    setChordMatched(false);
    setChordScore(0);
    setManualVerified(false);
    setRhythmTaps([]);
    setRhythmStatusMsg('');
    setQuizSelectedIdx(null);
    setTimerRunning(false);

    if (currentStep?.type === 'play_notes') {
      matcherRef.current = createSequenceMatcher(currentStep.expected, currentStep.tolerance);
      setSeqProgress({ index: 0, done: false, correctCount: 0, wrongCount: 0 });
    } else {
      matcherRef.current = null;
    }

    if (currentStep?.type === 'timer_practice') {
      setTimerSecondsLeft(Math.max(30, Math.round(currentStep.minutes * 60)));
    }

    return () => {
      clearDemoTimers();
      stopRhythmEngine();
    };
  }, [clearDemoTimers, currentStep, stopRhythmEngine]);

  // Cleanup speech and mic on unmount
  useEffect(() => {
    return () => {
      cancelSpeech();
      mic.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playNoteSequence = useCallback(
    (events: NoteEvent[], bpm: number) => {
      clearDemoTimers();
      if (events.length === 0) {
        return;
      }
      setIsPlayingDemo(true);
      const beatMs = (60 / Math.max(40, bpm)) * 1000;
      let offsetMs = 0;

      events.forEach((ev, idx) => {
        const durMs = Math.max(180, ev.beats * beatMs);
        const startId = window.setTimeout(() => {
          playNote(ev.pitch, Math.min(1.6, durMs / 1000), 0.72);
          setDemoActiveKeys([ev.pitch]);
          setStaffDemoIdx(idx);
        }, offsetMs);
        demoTimersRef.current.push(startId);
        offsetMs += durMs;
      });

      const endId = window.setTimeout(() => {
        setIsPlayingDemo(false);
        setDemoActiveKeys([]);
        setStaffDemoIdx(null);
      }, offsetMs + 120);
      demoTimersRef.current.push(endId);
    },
    [clearDemoTimers],
  );

  // Auto-play show_keys if playDemo is true
  useEffect(() => {
    if (currentStep?.type === 'show_keys' && currentStep.playDemo && currentStep.keys.length > 0) {
      const events: NoteEvent[] = currentStep.keys.map((pitch) => ({ pitch, beats: 1 }));
      const id = window.setTimeout(() => playNoteSequence(events, 72), 260);
      demoTimersRef.current.push(id);
    }
  }, [currentStep, playNoteSequence]);

  // Mic subscription for play_notes
  useEffect(() => {
    if (!activeLesson || currentStep?.type !== 'play_notes' || manualVerified) {
      return;
    }

    const unsub = mic.subscribeNote((detected) => {
      const matcher = matcherRef.current;
      if (!matcher) {
        return;
      }
      const prevIdx = seqProgress.index;
      const nextProgress = matcher.feed(detected);
      setSeqProgress(nextProgress);

      if (nextProgress.index > prevIdx) {
        setDetectedStatus('correct');
        setBurstMisses(0);
        if (nextProgress.done) {
          markStepCompleted(activeLesson.lesson_id, currentStep.id);
        }
      } else if (!nextProgress.done) {
        setDetectedStatus('wrong');
        setBurstMisses((prev) => {
          const next = prev + 1;
          if (next >= 3) {
            const events: NoteEvent[] = currentStep.expected.map((pitch) => ({
              pitch,
              beats: 1,
            }));
            playNoteSequence(events, currentStep.bpm ?? 68);
            return 0;
          }
          return next;
        });
      }
    });

    return unsub;
  }, [
    activeLesson,
    currentStep,
    manualVerified,
    markStepCompleted,
    mic,
    playNoteSequence,
    seqProgress.index,
  ]);

  // Live chord matching for play_chord
  useEffect(() => {
    if (
      !activeLesson ||
      currentStep?.type !== 'play_chord' ||
      mic.state !== 'listening' ||
      chordMatched
    ) {
      return;
    }
    const result = matchChord(mic.chroma, currentStep.expectedPitchClasses);
    setChordScore(Math.round(result.score * 100));
    if (result.matched) {
      setChordMatched(true);
      markStepCompleted(activeLesson.lesson_id, currentStep.id);
    }
  }, [activeLesson, chordMatched, currentStep, markStepCompleted, mic.chroma, mic.state]);

  // Countdown timer for timer_practice
  useEffect(() => {
    if (!timerRunning || currentStep?.type !== 'timer_practice') {
      return;
    }
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          if (activeLesson) {
            markStepCompleted(activeLesson.lesson_id, currentStep.id);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeLesson, currentStep, markStepCompleted, timerRunning]);

  // Rhythm tap handler
  const handleRhythmTap = useCallback(() => {
    if (currentStep?.type !== 'rhythm_tap' || !rhythmRunning || !activeLesson) {
      return;
    }
    const now = performance.now();
    const targets = rhythmTargetsRef.current;
    if (targets.length === 0) {
      return;
    }

    let bestIdx = -1;
    let bestAbsDelta = Number.POSITIVE_INFINITY;
    let bestSignedDelta = 0;

    targets.forEach((targetTime, idx) => {
      if (rhythmMatchedSetRef.current.has(idx)) {
        return;
      }
      const signed = now - targetTime;
      const abs = Math.abs(signed);
      if (abs < bestAbsDelta) {
        bestAbsDelta = abs;
        bestSignedDelta = signed;
        bestIdx = idx;
      }
    });

    if (bestIdx === -1) {
      return;
    }

    const hit = bestAbsDelta <= 120;
    if (hit || bestAbsDelta <= 260) {
      rhythmMatchedSetRef.current.add(bestIdx);
    }

    setRhythmTaps((prev) => {
      const next = [...prev, { hit, deltaMs: Math.round(bestSignedDelta) }];
      if (next.length >= currentStep.pattern.length) {
        markStepCompleted(activeLesson.lesson_id, currentStep.id);
        stopRhythmEngine();
      }
      return next;
    });

    if (hit) {
      setRhythmStatusMsg(`Chuẩn nhịp! (${Math.round(bestSignedDelta)} ms)`);
    } else if (bestSignedDelta < 0) {
      setRhythmStatusMsg(`Hơi sớm (${Math.round(bestSignedDelta)} ms)`);
    } else {
      setRhythmStatusMsg(`Hơi trễ (+${Math.round(bestSignedDelta)} ms)`);
    }
  }, [activeLesson, currentStep, markStepCompleted, rhythmRunning, stopRhythmEngine]);

  // Spacebar shortcut for rhythm_tap
  useEffect(() => {
    if (currentStep?.type !== 'rhythm_tap' || !rhythmRunning) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      handleRhythmTap();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStep, handleRhythmTap, rhythmRunning]);

  const startRhythmExercise = () => {
    if (currentStep?.type !== 'rhythm_tap') {
      return;
    }
    stopRhythmEngine();
    setRhythmTaps([]);
    setRhythmStatusMsg('Nghe 1 ô nhịp đếm chuẩn bị rồi gõ theo nhịp nhé!');
    rhythmMatchedSetRef.current = new Set();

    const ts = toValidTimeSignature(currentStep.timeSignature);
    const countInBeats = getBeatsPerMeasure(ts);
    const beatMs = (60 / Math.max(40, currentStep.bpm)) * 1000;
    const startOrigin = performance.now() + countInBeats * beatMs;

    const targets: number[] = [];
    let accBeats = 0;
    for (const beatLen of currentStep.pattern) {
      targets.push(startOrigin + accBeats * beatMs);
      accBeats += beatLen;
    }
    rhythmTargetsRef.current = targets;

    const met = createMetronome();
    met.setBpm(currentStep.bpm);
    met.setTimeSignature(ts);
    met.onBeat((beat) => setRhythmBeat(beat));
    rhythmMetronomeRef.current = met;
    setRhythmRunning(true);
    met.start();
  };

  if (!activeLessonFile || !activeLesson) {
    return (
      <div
        className="mx-auto max-w-2xl rounded-3xl border p-8 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <p className="text-lg font-bold text-theme-primary">
          Chưa tìm thấy bài học cho mô-đun {activeModuleId}
        </p>
        <p className="mt-2 text-sm text-theme-secondary">
          Bạn có thể quay lại trang mô-đun để xem tài liệu và lịch tập chi tiết.
        </p>
        <button
          type="button"
          onClick={() => (onBackToModule ? onBackToModule() : openModule(activeModuleId))}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại mô-đun</span>
        </button>
      </div>
    );
  }

  const handleBack = () => {
    clearDemoTimers();
    stopRhythmEngine();
    mic.stop();
    cancelSpeech();
    if (onBackToModule) {
      onBackToModule();
    } else {
      openModule(activeModuleId);
    }
  };

  const handleGoNextStep = () => {
    if (!currentStep) {
      return;
    }
    markStepCompleted(activeLesson.lesson_id, currentStep.id);
    if (stepIndex + 1 < activeLesson.steps.length) {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handleFinishLesson = () => {
    const stepDoneCount = lessonProgress[activeLesson.lesson_id]?.completedStepIds.length ?? 0;
    const ratio = (stepDoneCount + 1) / Math.max(1, activeLesson.steps.length);
    const stars: 1 | 2 | 3 = ratio >= 0.85 && selfRating >= 4 ? 3 : ratio >= 0.5 ? 2 : 1;

    const estimatedLessonMinutes = Math.max(
      5,
      Math.round(activeLessonFile.estimated_minutes / Math.max(1, activeLessonFile.lessons.length)),
    );

    if (currentStep) {
      markStepCompleted(activeLesson.lesson_id, currentStep.id);
    }
    completeLesson(activeLesson.lesson_id, stars);
    logPracticeSession({
      moduleId: activeModuleId,
      lessonId: activeLesson.lesson_id,
      minutes: estimatedLessonMinutes,
      selfRating,
      notes: reflectNotes.trim() || undefined,
    });
    setEarnedStars(stars);
    setCelebrating(true);
    mic.stop();
    stopRhythmEngine();
  };

  const currentLessonIdx = activeLessonFile.lessons.findIndex(
    (l) => l.lesson_id === activeLesson.lesson_id,
  );
  const nextLesson =
    currentLessonIdx >= 0 && currentLessonIdx + 1 < activeLessonFile.lessons.length
      ? activeLessonFile.lessons[currentLessonIdx + 1]
      : undefined;

  if (celebrating) {
    return (
      <div className="pb-4">
        <div
          className="mx-auto max-w-2xl rounded-3xl border p-6 text-center shadow-sm sm:p-8"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--status-success)',
          }}
        >
          <div
            className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--status-success-soft)',
              color: 'var(--status-success)',
            }}
          >
            <Award className="h-4 w-4" />
            <span>Hoàn thành bài học!</span>
          </div>

          <h1 className="font-display text-2xl font-bold text-theme-primary sm:text-3xl">
            {activeLesson.title}
          </h1>
          <p className="mt-1 text-sm text-theme-secondary">
            Tuyệt vời! Gia sư đã ghi nhận buổi tập hôm nay vào nhật ký tiến độ của bạn.
          </p>

          <div className="my-5">
            <Illustration id="celebrate" size="md" />
          </div>

          <div
            className="mb-6 flex items-center justify-center gap-2"
            aria-label={`Đạt ${earnedStars} trên 3 sao`}
          >
            {[1, 2, 3].map((starNum) => (
              <Star
                key={starNum}
                className="h-8 w-8"
                fill={starNum <= earnedStars ? '#D9A05B' : 'none'}
                stroke={starNum <= earnedStars ? '#D9A05B' : 'var(--border-strong)'}
              />
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-theme-primary"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại mô-đun {activeModuleId}</span>
            </button>

            {nextLesson && (
              <button
                type="button"
                onClick={() => {
                  setCelebrating(false);
                  openLesson(activeModuleId, nextLesson.lesson_id);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <span>Bài học tiếp theo: {nextLesson.title}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!currentStep) {
    return null;
  }

  const progressPercent = Math.round(((stepIndex + 1) / activeLesson.steps.length) * 100);
  const completedStepSet = new Set(lessonProgress[activeLesson.lesson_id]?.completedStepIds ?? []);
  const stepAlreadyCompleted = completedStepSet.has(currentStep.id);

  const isPlayNotesDone =
    currentStep.type === 'play_notes' &&
    (seqProgress.done || manualVerified || stepAlreadyCompleted);
  const isPlayChordDone =
    currentStep.type === 'play_chord' && (chordMatched || manualVerified || stepAlreadyCompleted);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header Bar */}
      <header
        className="rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium text-theme-primary"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Mô-đun {activeModuleId}</span>
          </button>

          <div className="text-center">
            <p className="text-xs font-semibold text-theme-muted">
              {activeModuleMeta?.title ?? activeModuleId} · Tuần {activeLesson.week}
            </p>
            <h1 className="font-display text-xl font-bold text-theme-primary sm:text-2xl">
              {activeLesson.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => updateTutorSettings({ voiceEnabled: !tutorSettings.voiceEnabled })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: tutorSettings.voiceEnabled
                ? 'var(--accent-primary-soft)'
                : 'var(--bg-surface-elevated)',
              color: tutorSettings.voiceEnabled ? 'var(--accent-primary)' : 'var(--text-secondary)',
            }}
            aria-pressed={tutorSettings.voiceEnabled}
          >
            {tutorSettings.voiceEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span>{tutorSettings.voiceEnabled ? 'Giọng đọc: Bật' : 'Giọng đọc: Tắt'}</span>
          </button>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs text-theme-muted">
            <span>{activeLesson.goal}</span>
            <span className="font-mono-tabular font-semibold">
              Bước {stepIndex + 1}/{activeLesson.steps.length}
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Step Card */}
      <section
        className="space-y-5 rounded-3xl border p-5 shadow-xs sm:p-7"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* 1. SAY */}
        {currentStep.type === 'say' && (
          <div className="space-y-5">
            <TutorBubble
              text={currentStep.text}
              mood={currentStep.mood}
              voiceEnabled={tutorSettings.voiceEnabled}
              voiceRate={tutorSettings.voiceRate}
            />
            {currentStep.illustration && <Illustration id={currentStep.illustration} size="md" />}
          </div>
        )}

        {/* 2. POSTURE CHECK */}
        {currentStep.type === 'posture_check' && (
          <div className="space-y-5">
            <TutorBubble
              text={currentStep.text}
              mood="caution"
              voiceEnabled={tutorSettings.voiceEnabled}
              voiceRate={tutorSettings.voiceRate}
            />
            <Illustration id={currentStep.illustration ?? 'posture-side'} size="sm" />
            <div className="space-y-2.5">
              {currentStep.checks.map((item, idx) => {
                const checked = Boolean(checkedPostureItems[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setCheckedPostureItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition"
                    style={{
                      backgroundColor: checked
                        ? 'var(--status-success-soft)'
                        : 'var(--bg-surface-elevated)',
                      borderColor: checked ? 'var(--status-success)' : 'var(--border-subtle)',
                    }}
                    aria-pressed={checked}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                      style={{
                        backgroundColor: checked ? 'var(--status-success)' : 'var(--bg-surface)',
                        borderColor: checked ? 'var(--status-success)' : 'var(--border-strong)',
                        color: '#FFFFFF',
                      }}
                    >
                      {checked && <Check className="h-4 w-4" />}
                    </span>
                    <span className="text-sm font-medium text-theme-primary">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. SHOW KEYS */}
        {currentStep.type === 'show_keys' &&
          (() => {
            const range = computePitchRange(currentStep.keys);
            return (
              <div className="space-y-5">
                <TutorBubble
                  text={currentStep.text}
                  mood="demo"
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-secondary-soft)',
                      color: 'var(--accent-secondary)',
                    }}
                  >
                    <HandIcon className="h-3.5 w-3.5" />
                    <span>
                      {currentStep.hand === 'L'
                        ? 'Tay trái (L)'
                        : currentStep.hand === 'R'
                          ? 'Tay phải (R)'
                          : 'Cả hai tay'}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      playNoteSequence(
                        currentStep.keys.map((pitch) => ({ pitch, beats: 1 })),
                        72,
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold text-theme-primary"
                    style={{
                      backgroundColor: 'var(--bg-surface-elevated)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>{isPlayingDemo ? 'Đang phát mẫu...' : 'Nghe mẫu'}</span>
                  </button>
                </div>

                <KeyboardDiagram
                  startPitch={range.startPitch}
                  endPitch={range.endPitch}
                  highlightedKeys={currentStep.keys}
                  fingers={currentStep.fingers}
                  hand={currentStep.hand}
                  pressedKeys={demoActiveKeys}
                  onKeyClick={(pitch) => playNote(pitch)}
                />
              </div>
            );
          })()}

        {/* 4. SHOW STAFF */}
        {currentStep.type === 'show_staff' && (
          <div className="space-y-5">
            <TutorBubble
              text={currentStep.text}
              mood="explain"
              voiceEnabled={tutorSettings.voiceEnabled}
              voiceRate={tutorSettings.voiceRate}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowStaffNames((prev) => !prev)}
                className="min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold text-theme-primary"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                {showStaffNames ? 'Ẩn tên nốt' : 'Hiện tên nốt'}
              </button>

              <button
                type="button"
                onClick={() =>
                  playNoteSequence(
                    currentStep.notes.map((n) => ({
                      pitch: n.pitch,
                      beats:
                        n.duration === 'w'
                          ? 4
                          : n.duration === 'hd'
                            ? 3
                            : n.duration === 'h'
                              ? 2
                              : n.duration === 'e'
                                ? 0.5
                                : 1,
                    })),
                    72,
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold text-theme-primary"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <Volume2 className="h-4 w-4" />
                <span>Nghe khuông nhạc</span>
              </button>
            </div>

            <StaffView
              clef={currentStep.clef}
              notes={currentStep.notes}
              timeSignature={currentStep.timeSignature}
              activeIndex={staffDemoIdx}
              showNoteNames={showStaffNames}
              onNoteClick={(note) => playNote(note.pitch)}
            />
          </div>
        )}

        {/* 5. LISTEN DEMO */}
        {currentStep.type === 'listen_demo' &&
          (() => {
            const pitches = currentStep.sequence.map((e) => e.pitch);
            const range = computePitchRange(pitches);
            const highlighted = Array.from(new Set(pitches));
            return (
              <div className="space-y-5">
                <TutorBubble
                  text={currentStep.text}
                  mood="demo"
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-theme-secondary">
                    <Headphones className="h-4 w-4" />
                    <span>Nhịp mẫu: {currentStep.bpm} BPM</span>
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      isPlayingDemo
                        ? clearDemoTimers()
                        : playNoteSequence(currentStep.sequence, currentStep.bpm)
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                  >
                    {isPlayingDemo ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{isPlayingDemo ? 'Dừng nghe mẫu' : 'Phát giai điệu mẫu'}</span>
                  </button>
                </div>

                <KeyboardDiagram
                  startPitch={range.startPitch}
                  endPitch={range.endPitch}
                  highlightedKeys={highlighted}
                  pressedKeys={demoActiveKeys}
                  onKeyClick={(pitch) => playNote(pitch)}
                />
              </div>
            );
          })()}

        {/* 6. PLAY NOTES */}
        {currentStep.type === 'play_notes' &&
          (() => {
            const range = computePitchRange(currentStep.expected);
            const activeTarget = currentStep.expected[seqProgress.index] ?? null;
            return (
              <div className="space-y-4">
                <TutorBubble
                  text={currentStep.text}
                  mood={isPlayNotesDone ? 'celebrate' : 'encourage'}
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <MicStatusBanner state={mic.state} />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => (mic.state === 'listening' ? mic.stop() : void mic.start())}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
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
                          <span>Bật Micro nghe đàn</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        playNoteSequence(
                          currentStep.expected.map((pitch) => ({ pitch, beats: 1 })),
                          currentStep.bpm ?? 68,
                        )
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium text-theme-primary"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Nghe mẫu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        matcherRef.current?.reset();
                        setSeqProgress({ index: 0, done: false, correctCount: 0, wrongCount: 0 });
                        setBurstMisses(0);
                        setDetectedStatus('neutral');
                        setManualVerified(false);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium text-theme-secondary"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Thử lại</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setManualVerified(true);
                      markStepCompleted(activeLesson.lesson_id, currentStep.id);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold"
                    style={{
                      borderColor: 'var(--status-success)',
                      backgroundColor: 'var(--status-success-soft)',
                      color: 'var(--status-success)',
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Mình đã đàn đúng ✓</span>
                  </button>
                </div>

                {/* Expected Sequence Chips */}
                <div className="flex flex-wrap items-center gap-2">
                  {currentStep.expected.map((note, idx) => {
                    const completed = manualVerified || idx < seqProgress.index;
                    const isCurrent = !manualVerified && idx === seqProgress.index;
                    return (
                      <span
                        key={`${note}-${idx}`}
                        className="rounded-xl border px-3 py-1.5 font-mono-tabular text-sm font-bold transition"
                        style={{
                          backgroundColor: completed
                            ? 'var(--status-success-soft)'
                            : isCurrent
                              ? 'var(--accent-primary-soft)'
                              : 'var(--bg-surface-elevated)',
                          borderColor: completed
                            ? 'var(--status-success)'
                            : isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--border-subtle)',
                          color: completed
                            ? 'var(--status-success)'
                            : isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--text-secondary)',
                        }}
                      >
                        {note}
                        {currentStep.fingers?.[idx] ? ` (${currentStep.fingers[idx]})` : ''}
                      </span>
                    );
                  })}
                </div>

                <KeyboardDiagram
                  startPitch={range.startPitch}
                  endPitch={range.endPitch}
                  highlightedKeys={activeTarget ? [activeTarget] : currentStep.expected}
                  fingers={
                    activeTarget && currentStep.fingers
                      ? [currentStep.fingers[seqProgress.index] ?? null]
                      : currentStep.fingers
                  }
                  hand={currentStep.hand}
                  pressedKeys={demoActiveKeys}
                  detectedPitch={mic.lastNote?.pitch ?? null}
                  detectedStatus={detectedStatus}
                  onKeyClick={(pitch) => playNote(pitch)}
                />

                {isPlayNotesDone ? (
                  <div
                    className="rounded-xl border p-3.5 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--status-success-soft)',
                      borderColor: 'var(--status-success)',
                      color: 'var(--status-success)',
                    }}
                  >
                    {currentStep.praise}
                  </div>
                ) : (
                  seqProgress.lastWrong && (
                    <div
                      className="rounded-xl border p-3.5 text-sm"
                      style={{
                        backgroundColor: 'var(--status-warning-soft)',
                        borderColor: 'var(--status-warning)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <p className="font-semibold">
                        Micro vừa nghe thấy nốt <strong>{seqProgress.lastWrong}</strong> (đang chờ{' '}
                        <strong>{activeTarget}</strong>).
                        {burstMisses > 0 ? ` (${burstMisses}/3 lần thử)` : ''}
                      </p>
                      <p className="mt-1 text-xs text-theme-secondary">{currentStep.hintOnFail}</p>
                    </div>
                  )
                )}
              </div>
            );
          })()}

        {/* 7. PLAY CHORD */}
        {currentStep.type === 'play_chord' &&
          (() => {
            const previewPitches = currentStep.expectedPitchClasses.map(pitchClassToPreviewPitch);
            const range = computePitchRange(previewPitches);
            return (
              <div className="space-y-4">
                <TutorBubble
                  text={currentStep.text}
                  mood={isPlayChordDone ? 'celebrate' : 'encourage'}
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <MicStatusBanner state={mic.state} />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => (mic.state === 'listening' ? mic.stop() : void mic.start())}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                      style={{
                        backgroundColor:
                          mic.state === 'listening'
                            ? 'var(--status-danger)'
                            : 'var(--accent-secondary)',
                      }}
                    >
                      {mic.state === 'listening' ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                      <span>
                        {mic.state === 'listening' ? 'Tắt Micro' : 'Bật Micro nghe hợp âm'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        previewPitches.forEach((p, idx) => {
                          window.setTimeout(() => playNote(p, 1.3, 0.65), idx * 55);
                        });
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium text-theme-primary"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Nghe hợp âm mẫu</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setManualVerified(true);
                      markStepCompleted(activeLesson.lesson_id, currentStep.id);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold"
                    style={{
                      borderColor: 'var(--status-success)',
                      backgroundColor: 'var(--status-success-soft)',
                      color: 'var(--status-success)',
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Mình đã đàn đúng ✓</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-theme-muted">
                    Các nốt trong hợp âm:
                  </span>
                  {currentStep.expectedPitchClasses.map((pc) => (
                    <span
                      key={pc}
                      className="rounded-lg px-2.5 py-1 font-mono-tabular text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--accent-primary-soft)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      {pc}
                    </span>
                  ))}
                  {mic.state === 'listening' && (
                    <span className="ml-auto text-xs font-medium tabular-nums text-theme-secondary">
                      Độ khớp hợp âm: {chordScore}%
                    </span>
                  )}
                </div>

                <KeyboardDiagram
                  startPitch={range.startPitch}
                  endPitch={range.endPitch}
                  highlightedKeys={previewPitches}
                  hand="both"
                  onKeyClick={(pitch) => playNote(pitch)}
                />

                {isPlayChordDone ? (
                  <div
                    className="rounded-xl border p-3.5 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--status-success-soft)',
                      borderColor: 'var(--status-success)',
                      color: 'var(--status-success)',
                    }}
                  >
                    {currentStep.praise}
                  </div>
                ) : (
                  mic.state === 'listening' &&
                  chordScore > 25 && (
                    <p className="text-xs text-theme-secondary">{currentStep.hintOnFail}</p>
                  )
                )}
              </div>
            );
          })()}

        {/* 8. RHYTHM TAP */}
        {currentStep.type === 'rhythm_tap' &&
          (() => {
            const hitCount = rhythmTaps.filter((t) => t.hit).length;
            return (
              <div className="space-y-4">
                <TutorBubble
                  text={currentStep.text}
                  mood="demo"
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <div
                  className="rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      Nhịp:{' '}
                      <strong className="font-mono-tabular">{currentStep.timeSignature}</strong> ·{' '}
                      <strong className="font-mono-tabular">{currentStep.bpm} BPM</strong>
                    </span>
                    {rhythmRunning && (
                      <span
                        className="rounded-full px-3 py-0.5 text-xs font-bold tabular-nums"
                        style={{
                          backgroundColor: 'var(--accent-primary-soft)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        Phách {rhythmBeat || '-'}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {currentStep.pattern.map((beats, idx) => {
                      const tap = rhythmTaps[idx];
                      return (
                        <span
                          key={idx}
                          className="rounded-xl border px-3 py-1.5 font-mono-tabular text-xs font-bold"
                          style={{
                            backgroundColor: tap
                              ? tap.hit
                                ? 'var(--status-success-soft)'
                                : 'var(--status-warning-soft)'
                              : 'var(--bg-surface)',
                            borderColor: tap
                              ? tap.hit
                                ? 'var(--status-success)'
                                : 'var(--status-warning)'
                              : 'var(--border-subtle)',
                          }}
                        >
                          {beats} phách
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => (rhythmRunning ? stopRhythmEngine() : startRhythmExercise())}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                      style={{
                        backgroundColor: rhythmRunning
                          ? 'var(--status-danger)'
                          : 'var(--accent-secondary)',
                      }}
                    >
                      {rhythmRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{rhythmRunning ? 'Dừng nhịp' : 'Bắt đầu đếm nhịp'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRhythmTap}
                      disabled={!rhythmRunning}
                      className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-xl px-5 py-3 text-base font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Chạm nhịp ở đây (hoặc nhấn phím Space)
                    </button>
                  </div>

                  {rhythmStatusMsg && (
                    <p className="mt-3 text-sm font-medium text-theme-primary">{rhythmStatusMsg}</p>
                  )}

                  {rhythmTaps.length >= currentStep.pattern.length && (
                    <p
                      className="mt-2 text-sm font-semibold"
                      style={{ color: 'var(--status-success)' }}
                    >
                      Hoàn thành lượt gõ nhịp: {hitCount}/{currentStep.pattern.length} phách chuẩn
                      (±120 ms).
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      stopRhythmEngine();
                      markStepCompleted(activeLesson.lesson_id, currentStep.id);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold"
                    style={{
                      borderColor: 'var(--status-success)',
                      backgroundColor: 'var(--status-success-soft)',
                      color: 'var(--status-success)',
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Mình đã đàn đúng ✓</span>
                  </button>
                </div>
              </div>
            );
          })()}

        {/* 9. QUIZ */}
        {currentStep.type === 'quiz' && (
          <div className="space-y-4">
            <TutorBubble
              text={currentStep.question}
              mood="explain"
              voiceEnabled={tutorSettings.voiceEnabled}
              voiceRate={tutorSettings.voiceRate}
            />

            <div className="space-y-2.5">
              {currentStep.options.map((option, idx) => {
                const isSelected = quizSelectedIdx === idx;
                const isCorrect = idx === currentStep.correctIndex;
                const showResult = quizSelectedIdx !== null;

                let bg = 'var(--bg-surface-elevated)';
                let border = 'var(--border-subtle)';
                if (showResult && isCorrect) {
                  bg = 'var(--status-success-soft)';
                  border = 'var(--status-success)';
                } else if (showResult && isSelected && !isCorrect) {
                  bg = 'var(--status-danger-soft)';
                  border = 'var(--status-danger)';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuizSelectedIdx(idx);
                      if (idx === currentStep.correctIndex) {
                        markStepCompleted(activeLesson.lesson_id, currentStep.id);
                      }
                    }}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium text-theme-primary transition"
                    style={{ backgroundColor: bg, borderColor: border }}
                  >
                    <span>{option}</span>
                    {showResult && isCorrect && (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--status-success)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {quizSelectedIdx !== null && (
              <div
                className="rounded-xl border p-4 text-sm leading-relaxed"
                style={{
                  backgroundColor:
                    quizSelectedIdx === currentStep.correctIndex
                      ? 'var(--status-success-soft)'
                      : 'var(--status-warning-soft)',
                  borderColor:
                    quizSelectedIdx === currentStep.correctIndex
                      ? 'var(--status-success)'
                      : 'var(--status-warning)',
                }}
              >
                <p className="font-bold">
                  {quizSelectedIdx === currentStep.correctIndex
                    ? 'Chính xác!'
                    : 'Chưa đúng rồi, thử lại hoặc xem giải thích nhé:'}
                </p>
                <p className="mt-1 text-theme-secondary">{currentStep.explanation}</p>
              </div>
            )}
          </div>
        )}

        {/* 10. TIMER PRACTICE */}
        {currentStep.type === 'timer_practice' &&
          (() => {
            const mins = Math.floor(timerSecondsLeft / 60);
            const secs = timerSecondsLeft % 60;
            const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            return (
              <div className="space-y-5">
                <TutorBubble
                  text={currentStep.text}
                  mood="encourage"
                  voiceEnabled={tutorSettings.voiceEnabled}
                  voiceRate={tutorSettings.voiceRate}
                />

                <div
                  className="rounded-2xl border p-5 text-center"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-theme-muted">
                    <Timer className="h-4 w-4" />
                    <span>Đồng hồ luyện tập tập trung ({currentStep.minutes} phút)</span>
                  </div>
                  <p className="my-3 font-mono-tabular text-4xl font-bold text-theme-primary">
                    {formatted}
                  </p>

                  {(currentStep.bpmStart || currentStep.bpmTarget) && (
                    <p className="mb-4 text-sm text-theme-secondary">
                      Nhịp mục tiêu:{' '}
                      <strong className="font-mono-tabular text-theme-primary">
                        {currentStep.bpmStart ?? 60} → {currentStep.bpmTarget ?? 76} BPM
                      </strong>
                    </p>
                  )}

                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{timerRunning ? 'Tạm dừng' : 'Bắt đầu bấm giờ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSecondsLeft(Math.max(30, Math.round(currentStep.minutes * 60)));
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium text-theme-primary"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Đặt lại</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => launchMetronomeAtBpm(currentStep.bpmStart ?? 60)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold"
                      style={{
                        borderColor: 'var(--accent-secondary)',
                        color: 'var(--accent-secondary)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <Clock className="h-4 w-4" />
                      <span>Mở Metronome ({currentStep.bpmStart ?? 60} BPM)</span>
                    </button>
                  </div>
                </div>

                <div
                  className="rounded-xl border p-4 text-sm"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    borderColor: 'var(--accent-primary)',
                  }}
                >
                  <p className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                    Quy tắc Metronome 3x & An toàn tay
                  </p>
                  <p className="mt-1 text-theme-primary">{currentStep.reminder}</p>
                </div>
              </div>
            );
          })()}

        {/* 11. REFLECT */}
        {currentStep.type === 'reflect' && (
          <div className="space-y-5">
            <TutorBubble
              text={currentStep.prompt}
              mood="encourage"
              voiceEnabled={tutorSettings.voiceEnabled}
              voiceRate={tutorSettings.voiceRate}
            />

            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-semibold text-theme-primary">
                  Bạn tự đánh giá mức độ thoải mái và tự tin hôm nay (1–5):
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => {
                    const selected = selfRating === rating;
                    return (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setSelfRating(rating)}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-2 text-sm font-bold transition"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-primary-soft)'
                            : 'var(--bg-surface-elevated)',
                          borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                          color: selected ? 'var(--accent-primary)' : 'var(--text-primary)',
                        }}
                        aria-pressed={selected}
                      >
                        <span>{rating} ★</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-theme-primary">
                  Ghi chú nhanh cho buổi sau (không bắt buộc)
                </span>
                <textarea
                  rows={3}
                  value={reflectNotes}
                  onChange={(e) => setReflectNotes(e.target.value)}
                  placeholder="Ví dụ: Đoạn chuyển ngón tay trái còn hơi cứng, mai khởi động chậm ở 60 BPM..."
                  className="w-full rounded-xl border p-3 text-sm text-theme-primary"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-5 sm:pr-60"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium text-theme-primary disabled:opacity-40"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Bước trước</span>
          </button>

          {stepIndex + 1 < activeLesson.steps.length ? (
            <button
              type="button"
              onClick={handleGoNextStep}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span>Bước tiếp theo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishLesson}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
              style={{ backgroundColor: 'var(--status-success)' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>Hoàn thành bài học</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
