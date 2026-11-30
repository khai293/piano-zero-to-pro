export type GeminiModelId =
  'gemini-4-hydrogen' | 'gemini-3.5-flash-lite' | 'gemini-4-argon' | 'gemini-4-neon';

export interface GeminiModelOption {
  id: GeminiModelId;
  label: string;
  description: string;
}

export interface AiTutorSettings {
  apiKey: string;
  maskedApiKey: string;
  hasApiKey: boolean;
  model: GeminiModelId;
}

export const DEFAULT_GEMINI_MODEL: GeminiModelId = 'gemini-4-hydrogen';

export const GEMINI_MODEL_OPTIONS: readonly GeminiModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Khuyên dùng)',
    description: 'Nhanh, cân bằng và giải thích sư phạm chi tiết.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    description: 'Phản hồi siêu nhanh, tiết kiệm hạn mức miễn phí.',
  },
  {
    id: 'gemini-4-argon',
    label: 'Gemini 4 Argon',
    description: 'Phân tích hòa âm, cấu trúc và kỹ thuật sâu hơn.',
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    description: 'Suy luận chuyên sâu (khuyến nghị cho tài khoản trả phí).',
  },
] as const;

const API_KEY_STORAGE_KEY = 'piano_ai_tutor_api_key_v1';
const MODEL_STORAGE_KEY = 'piano_ai_tutor_model_v1';

const VALID_MODEL_IDS = new Set<string>(GEMINI_MODEL_OPTIONS.map((option) => option.id));

function getSafeLocalStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Normalizes a model identifier, falling back to the recommended fast text model
 * if an empty or deprecated identifier is encountered.
 */
export function normalizeGeminiModel(model: string | null | undefined): GeminiModelId {
  if (model && VALID_MODEL_IDS.has(model)) {
    return model as GeminiModelId;
  }
  return DEFAULT_GEMINI_MODEL;
}

/**
 * Reads the user-provided Gemini API key from browser localStorage.
 * Returns an empty string if unset or if storage access is restricted.
 */
export function getStoredApiKey(): string {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return '';
  }
  try {
    const value = storage.getItem(API_KEY_STORAGE_KEY);
    return value ? value.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Persists the user-provided Gemini API key in browser localStorage only.
 * Passing an empty string clears the stored key.
 */
export function saveApiKey(rawKey: string): boolean {
  const storage = getSafeLocalStorage();
  const trimmed = rawKey.trim();
  if (!storage) {
    return false;
  }
  try {
    if (!trimmed) {
      storage.removeItem(API_KEY_STORAGE_KEY);
      return true;
    }
    storage.setItem(API_KEY_STORAGE_KEY, trimmed);
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes the stored Gemini API key from browser localStorage.
 */
export function clearApiKey(): void {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

/**
 * Returns true if a non-empty user API key is configured in localStorage.
 */
export function hasConfiguredApiKey(): boolean {
  return getStoredApiKey().length > 0;
}

/**
 * Masks an API key for safe display (e.g., "AIza...xxxx") without exposing the secret.
 */
export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.length <= 8) {
    return `${trimmed.slice(0, 2)}...${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
}

/**
 * Reads the selected Gemini model from browser localStorage.
 */
export function getStoredModel(): GeminiModelId {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return DEFAULT_GEMINI_MODEL;
  }
  try {
    return normalizeGeminiModel(storage.getItem(MODEL_STORAGE_KEY));
  } catch {
    return DEFAULT_GEMINI_MODEL;
  }
}

/**
 * Saves the selected Gemini model identifier to browser localStorage.
 */
export function saveModel(model: GeminiModelId): void {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(MODEL_STORAGE_KEY, normalizeGeminiModel(model));
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

/**
 * Returns a snapshot of the current AI tutor settings without logging secrets.
 */
export function getAiSettings(): AiTutorSettings {
  const apiKey = getStoredApiKey();
  return {
    apiKey,
    maskedApiKey: maskApiKey(apiKey),
    hasApiKey: apiKey.length > 0,
    model: getStoredModel(),
  };
}
