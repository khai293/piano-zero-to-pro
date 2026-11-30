import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  Music,
  Piano,
  Volume2,
} from 'lucide-react';
import { useMicListener } from '../../hooks/useMicListener';
import { useAppStore, type PianoType } from '../../state/useAppStore';
import type { DailyPlanMinutes } from '../../types/curriculum';
import { playNote } from '../../utils/audio';
import { Illustration } from '../visuals/Illustration';

export interface OnboardingViewProps {
  onComplete?: () => void;
}

const TOTAL_STEPS = 4;

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const {
    learnerProfile,
    dailyPlanMinutes,
    tutorSettings,
    updateLearnerProfile,
    setDailyPlanMinutes,
    updateTutorSettings,
    setSelectedModuleId,
    completeOnboarding,
  } = useAppStore();

  const [step, setStep] = useState<number>(1);
  const [nameInput, setNameInput] = useState<string>(learnerProfile.name);
  const [calibrationMessage, setCalibrationMessage] = useState<string | null>(null);

  const mic = useMicListener({ minClarity: 0.8, minRms: 0.012, minNoteMs: 160 });

  useEffect(() => {
    mic.setTuningOffsetCents(tutorSettings.micTuningOffsetCents);
  }, [mic, tutorSettings.micTuningOffsetCents]);

  const rmsPercent = Math.min(100, Math.round(mic.level * 420));

  const handleSaveName = () => {
    updateLearnerProfile({ name: nameInput.trim() || 'Bạn' });
  };

  const handleCalibrateA4 = () => {
    if (!mic.lastNote || !Number.isFinite(mic.lastNote.frequency) || mic.lastNote.frequency <= 0) {
      setCalibrationMessage(
        'Hãy bấm giữ phím La giữa (A4) khoảng 1 giây rồi nhấn lại nút này nhé.',
      );
      return;
    }
    const rawOffset = Math.round(1200 * Math.log2(440 / mic.lastNote.frequency));
    const clampedOffset = Math.max(-50, Math.min(50, rawOffset));
    updateTutorSettings({ micTuningOffsetCents: clampedOffset });
    mic.setTuningOffsetCents(clampedOffset);
    setCalibrationMessage(
      `Đã cân chỉnh micro theo phím bạn vừa đàn (${clampedOffset >= 0 ? `+${clampedOffset}` : clampedOffset} cents).`,
    );
  };

  const handleFinish = (destination: 'today' | 'placement') => {
    mic.stop();
    updateLearnerProfile({ name: nameInput.trim() || 'Bạn' });
    if (destination === 'today') {
      setSelectedModuleId('M01');
    }
    completeOnboarding(destination);
    onComplete?.();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div
        className="rounded-3xl border p-6 shadow-sm sm:p-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Illustration id="tutor-avatar" size="avatar" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-theme-muted">
                Làm quen cùng gia sư 1:1
              </p>
              <h1 className="font-display text-2xl font-bold text-theme-primary">
                Thiết lập phòng tập của bạn
              </h1>
            </div>
          </div>
          <span
            className="rounded-full px-3 py-1 text-xs font-semibold tabular-nums"
            style={{
              backgroundColor: 'var(--accent-primary-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            Bước {step}/{TOTAL_STEPS}
          </span>
        </div>

        <div
          className="mb-6 h-2 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
        >
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${(step / TOTAL_STEPS) * 100}%`,
              backgroundColor: 'var(--accent-primary)',
            }}
          />
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-theme-primary">Gia sư nên gọi bạn là gì?</h2>
              <p className="mt-1 text-sm text-theme-secondary">
                Mình sẽ đồng hành 1:1 với bạn từ những phím đàn đầu tiên đến khi chơi thành thạo.
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-theme-primary">
                Tên hoặc biệt danh của bạn
              </span>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ví dụ: Minh, Lan, An..."
                className="min-h-[48px] w-full rounded-xl border px-4 py-2.5 text-base text-theme-primary"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-theme-primary">
                Bạn đang tập trên loại đàn nào?
              </h2>
              <p className="mt-1 text-sm text-theme-secondary">
                Ứng dụng dùng micro để nghe trực tiếp tiếng đàn thật nên bạn không cần dây MIDI.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    type: 'digital_no_midi' as PianoType,
                    title: 'Piano điện (không cần MIDI)',
                    desc: 'Đàn piano điện hoặc organ phím nặng đặt gần micro máy tính/điện thoại.',
                  },
                  {
                    type: 'acoustic' as PianoType,
                    title: 'Piano cơ (Upright / Grand)',
                    desc: 'Đàn piano cơ truyền thống; gia sư sẽ hỗ trợ cân chỉnh cao độ theo đàn.',
                  },
                ] as const
              ).map((option) => {
                const selected = learnerProfile.pianoType === option.type;
                return (
                  <button
                    key={option.type}
                    type="button"
                    onClick={() => updateLearnerProfile({ pianoType: option.type })}
                    className="flex min-h-[112px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition"
                    style={{
                      backgroundColor: selected
                        ? 'var(--accent-primary-soft)'
                        : 'var(--bg-surface-elevated)',
                      borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    }}
                    aria-pressed={selected}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Piano
                        className="h-5 w-5"
                        style={{
                          color: selected ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        }}
                      />
                      {selected && (
                        <CheckCircle2
                          className="h-5 w-5"
                          style={{ color: 'var(--accent-primary)' }}
                        />
                      )}
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-bold text-theme-primary">{option.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-theme-secondary">
                        {option.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-theme-primary">Kiểm tra & cân chỉnh Micro</h2>
              <p className="mt-1 text-sm text-theme-secondary">
                Thử bật micro và bấm một phím trên đàn. Nếu chưa có micro lúc này, bạn vẫn học được
                bình thường bằng nút tự xác nhận!
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => (mic.state === 'listening' ? mic.stop() : void mic.start())}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition"
                style={{
                  backgroundColor:
                    mic.state === 'listening' ? 'var(--status-danger)' : 'var(--accent-secondary)',
                }}
              >
                {mic.state === 'listening' ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span>Tắt micro</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Bật micro kiểm tra</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => playNote('A4', 1.1, 0.75)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium text-theme-primary"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <Volume2 className="h-4 w-4" />
                <span>Nghe mẫu La (A4)</span>
              </button>
            </div>

            {(mic.state === 'denied' || mic.state === 'unsupported') && (
              <div
                className="flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--status-warning-soft)',
                  borderColor: 'var(--status-warning)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: 'var(--status-warning)' }}
                />
                <div>
                  <p className="font-semibold">
                    Trình duyệt chưa cấp quyền micro hoặc đang mở bằng tệp tĩnh.
                  </p>
                  <p className="mt-0.5 text-theme-secondary">
                    Mẹo: Hãy chạy tệp{' '}
                    <code className="font-mono-tabular font-semibold">start-piano.bat</code> (mở qua{' '}
                    <code className="font-mono-tabular">localhost</code>) để dùng micro ổn định,
                    hoặc bỏ qua bước này và dùng nút{' '}
                    <strong>&ldquo;Mình đã đàn đúng ✓&rdquo;</strong> trong bài học.
                  </p>
                </div>
              </div>
            )}

            <div
              className="space-y-3 rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-theme-secondary">
                  <span>Mức âm thanh micro</span>
                  <span className="tabular-nums">{rmsPercent}%</span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-75"
                    style={{
                      width: `${rmsPercent}%`,
                      backgroundColor:
                        rmsPercent > 15 ? 'var(--status-success)' : 'var(--accent-secondary)',
                    }}
                  />
                </div>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-theme-muted" />
                  <span className="text-sm text-theme-secondary">
                    Nốt đang nghe:{' '}
                    <strong className="font-mono-tabular text-theme-primary">
                      {mic.lastNote
                        ? `${mic.lastNote.pitch} (${mic.lastNote.cents >= 0 ? `+${mic.lastNote.cents}` : mic.lastNote.cents} cents)`
                        : 'Chưa có tín hiệu'}
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCalibrateA4}
                  disabled={mic.state !== 'listening'}
                  className="min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50"
                  style={{
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  Bấm phím La (A4) để cân chỉnh
                </button>
              </div>

              <label className="block pt-1">
                <span className="mb-1 flex items-center justify-between text-xs text-theme-muted">
                  <span>Độ lệch chỉnh dây đàn (cents)</span>
                  <span className="font-mono-tabular font-semibold text-theme-primary">
                    {tutorSettings.micTuningOffsetCents >= 0
                      ? `+${tutorSettings.micTuningOffsetCents}`
                      : tutorSettings.micTuningOffsetCents}{' '}
                    cents
                  </span>
                </span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={tutorSettings.micTuningOffsetCents}
                  onChange={(e) => {
                    const cents = Number.parseInt(e.target.value, 10);
                    updateTutorSettings({ micTuningOffsetCents: cents });
                    mic.setTuningOffsetCents(cents);
                  }}
                  className="w-full"
                />
              </label>

              {calibrationMessage && (
                <p className="text-xs font-medium" style={{ color: 'var(--status-success)' }}>
                  {calibrationMessage}
                </p>
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-theme-primary">
                Mỗi ngày bạn có thể tập bao nhiêu phút?
              </h2>
              <p className="mt-1 text-sm text-theme-secondary">
                Gia sư sẽ tự động chia lịch 5 trụ cột (Kỹ thuật, Thị tấu, Tác phẩm, Lý thuyết/Tai
                nghe, Ôn tập) theo quỹ thời gian của bạn.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {([30, 60, 90] as DailyPlanMinutes[]).map((mins) => {
                const selected = dailyPlanMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyPlanMinutes(mins)}
                    className="flex min-h-[84px] flex-col items-center justify-center rounded-2xl border p-3 transition"
                    style={{
                      backgroundColor: selected
                        ? 'var(--accent-primary-soft)'
                        : 'var(--bg-surface-elevated)',
                      borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    }}
                    aria-pressed={selected}
                  >
                    <Clock
                      className="mb-1 h-4 w-4"
                      style={{
                        color: selected ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      }}
                    />
                    <span className="text-lg font-bold tabular-nums text-theme-primary">
                      {mins} phút
                    </span>
                    <span className="text-xs text-theme-muted">
                      {mins === 30 ? 'Bận rộn' : mins === 60 ? 'Tiêu chuẩn' : 'Chuyên sâu'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-sm font-semibold text-theme-primary">
                Bạn đã từng học piano trước đây chưa?
              </p>
              <p className="mt-1 text-xs text-theme-secondary">
                Nếu mới bắt đầu từ con số 0, hãy vào thẳng Bài 1 (M01). Nếu đã biết đọc nốt hoặc
                từng chơi đàn, làm bài kiểm tra xếp lớp 5 phút sẽ giúp bạn nhảy thẳng tới đúng trình
                độ.
              </p>
            </div>
          </div>
        )}

        <div
          className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium text-theme-primary"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish('today')}
              className="min-h-[44px] px-2 text-sm font-medium text-theme-muted underline-offset-4 hover:underline"
            >
              Bỏ qua thiết lập
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1) {
                  handleSaveName();
                }
                if (step === 3) {
                  mic.stop();
                }
                setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span>Tiếp tục</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleFinish('placement')}
                className="min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-theme-primary"
                style={{
                  borderColor: 'var(--accent-secondary)',
                  color: 'var(--accent-secondary)',
                }}
              >
                Làm bài xếp lớp (5 phút)
              </button>
              <button
                type="button"
                onClick={() => handleFinish('today')}
                className="min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Bắt đầu từ M01
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
