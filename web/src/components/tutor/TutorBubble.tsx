import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { TutorMood } from '../../types/lesson';
import { cancelSpeech, isSpeechSupported, speakVietnamese } from '../../utils/speech';
import { Illustration } from '../visuals/Illustration';

export interface TutorBubbleProps {
  text: string;
  mood?: TutorMood;
  voiceEnabled?: boolean;
  voiceRate?: number;
  animateTyping?: boolean;
  onToggleVoice?: () => void;
}

const MOOD_STYLES: Record<
  TutorMood,
  { label: string; borderColor: string; badgeBg: string; badgeText: string }
> = {
  welcome: {
    label: 'Chào bạn',
    borderColor: 'var(--accent-primary)',
    badgeBg: 'var(--accent-primary-soft)',
    badgeText: 'var(--accent-primary)',
  },
  explain: {
    label: 'Gia sư giải thích',
    borderColor: 'var(--accent-secondary)',
    badgeBg: 'var(--accent-secondary-soft)',
    badgeText: 'var(--accent-secondary)',
  },
  demo: {
    label: 'Làm mẫu',
    borderColor: 'var(--accent-primary)',
    badgeBg: 'var(--accent-primary-soft)',
    badgeText: 'var(--accent-primary)',
  },
  encourage: {
    label: 'Động viên',
    borderColor: 'var(--status-success)',
    badgeBg: 'var(--status-success-soft)',
    badgeText: 'var(--status-success)',
  },
  celebrate: {
    label: 'Tuyệt vời!',
    borderColor: 'var(--status-success)',
    badgeBg: 'var(--status-success-soft)',
    badgeText: 'var(--status-success)',
  },
  caution: {
    label: 'Lưu ý an toàn',
    borderColor: 'var(--status-warning)',
    badgeBg: 'var(--status-warning-soft)',
    badgeText: 'var(--status-warning)',
  },
};

export function TutorBubble({
  text,
  mood = 'explain',
  voiceEnabled = false,
  voiceRate = 0.96,
  animateTyping = true,
  onToggleVoice,
}: TutorBubbleProps) {
  const [visibleChars, setVisibleChars] = useState<number>(animateTyping ? 0 : text.length);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    if (!animateTyping) {
      setVisibleChars(text.length);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisibleChars(text.length);
      return;
    }

    setVisibleChars(0);
    const stepSize = Math.max(2, Math.ceil(text.length / 26));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + stepSize >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return prev + stepSize;
      });
    }, 18);

    return () => window.clearInterval(timer);
  }, [animateTyping, text]);

  useEffect(() => {
    if (!voiceEnabled || !speechAvailable) {
      cancelSpeech();
      setIsSpeaking(false);
      return;
    }

    speakVietnamese(text, {
      rate: voiceRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });

    return () => {
      cancelSpeech();
    };
  }, [speechAvailable, text, voiceEnabled, voiceRate]);

  const handleManualSpeak = () => {
    if (isSpeaking) {
      cancelSpeech();
      setIsSpeaking(false);
      return;
    }
    if (onToggleVoice && !voiceEnabled) {
      onToggleVoice();
      return;
    }
    speakVietnamese(text, {
      rate: voiceRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const style = MOOD_STYLES[mood] ?? MOOD_STYLES.explain;
  const displayedText = text.slice(0, visibleChars);
  const isTyping = visibleChars < text.length;

  return (
    <div className="flex items-start gap-3">
      <Illustration id="tutor-avatar" size="avatar" />

      <div
        className="relative flex-1 rounded-2xl border-l-4 border px-4 py-3 shadow-xs transition-colors"
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          borderColor: 'var(--border-subtle)',
          borderLeftColor: style.borderColor,
        }}
        onClick={() => {
          if (isTyping) {
            setVisibleChars(text.length);
          }
        }}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
          >
            {style.label}
          </span>

          {speechAvailable && (
            <div className="flex items-center gap-1.5">
              {onToggleVoice && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVoice();
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition hover:opacity-90"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: voiceEnabled
                      ? 'var(--accent-primary-soft)'
                      : 'var(--bg-surface)',
                    color: voiceEnabled ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                  aria-pressed={voiceEnabled}
                  aria-label={voiceEnabled ? 'Tắt giọng đọc gia sư' : 'Bật giọng đọc gia sư'}
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{voiceEnabled ? 'Đang bật tiếng' : 'Đọc lời'}</span>
                </button>
              )}

              {!onToggleVoice && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleManualSpeak();
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition hover:opacity-90"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: isSpeaking
                      ? 'var(--accent-primary-soft)'
                      : 'var(--bg-surface)',
                    color: isSpeaking ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                  aria-label={isSpeaking ? 'Dừng đọc' : 'Nghe gia sư đọc'}
                >
                  {isSpeaking ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  <span>{isSpeaking ? 'Dừng' : 'Nghe'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <p className="whitespace-pre-line text-sm leading-relaxed text-theme-primary sm:text-base">
          {displayedText}
          {isTyping && (
            <span
              className="ml-0.5 inline-block h-4 w-1.5 animate-pulse align-middle"
              style={{ backgroundColor: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
          )}
        </p>
      </div>
    </div>
  );
}
