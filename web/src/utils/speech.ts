export interface SpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

function getSpeechSynthesisApi(): SpeechSynthesis | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return 'speechSynthesis' in window && window.speechSynthesis ? window.speechSynthesis : null;
  } catch {
    return null;
  }
}

export function isSpeechSupported(): boolean {
  return getSpeechSynthesisApi() !== null && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function pickVietnameseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    const voices = synth.getVoices();
    if (!voices || voices.length === 0) {
      return null;
    }
    const exactMatch = voices.find((voice) => voice.lang.toLowerCase() === 'vi-vn');
    if (exactMatch) {
      return exactMatch;
    }
    const prefixMatch = voices.find((voice) => voice.lang.toLowerCase().startsWith('vi'));
    return prefixMatch ?? null;
  } catch {
    return null;
  }
}

export function clampSpeechRate(rate: number): number {
  if (!Number.isFinite(rate)) {
    return 0.96;
  }
  return Math.min(1.6, Math.max(0.65, rate));
}

export function cancelSpeech(): void {
  const synth = getSpeechSynthesisApi();
  if (!synth) {
    return;
  }
  try {
    synth.cancel();
  } catch {
    // Ignore browser speech synthesis cancellation errors
  }
}

export function speakVietnamese(text: string, options: SpeechOptions = {}): boolean {
  const cleanedText = text.trim();
  if (!cleanedText || !isSpeechSupported()) {
    return false;
  }

  const synth = getSpeechSynthesisApi();
  if (!synth) {
    return false;
  }

  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = 'vi-VN';
    utterance.rate = clampSpeechRate(options.rate ?? 0.96);
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;

    const viVoice = pickVietnameseVoice(synth);
    if (viVoice) {
      utterance.voice = viVoice;
    }

    if (options.onStart) {
      utterance.onstart = () => options.onStart?.();
    }
    if (options.onEnd) {
      utterance.onend = () => options.onEnd?.();
    }
    if (options.onError) {
      utterance.onerror = () => options.onError?.();
    }

    synth.speak(utterance);
    return true;
  } catch {
    options.onError?.();
    return false;
  }
}
