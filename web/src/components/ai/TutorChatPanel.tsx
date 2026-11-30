import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  MessageCircle,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearApiKey,
  GEMINI_MODEL_OPTIONS,
  getAiSettings,
  saveApiKey,
  saveModel,
  type AiTutorSettings,
  type GeminiModelId,
} from '../../ai/settings';
import {
  answerOfflineFromCurriculum,
  formatGeminiErrorMessage,
  generateOfflinePracticeReview,
  streamPracticeSummary,
  streamTutorChatReply,
  type TutorChatMessage,
  type TutorContext,
} from '../../ai/tutorService';
import { ALL_MODULES, getModuleById } from '../../data/curriculumLoader';
import { useAppStore } from '../../state/useAppStore';
import type { LessonStep, TutorLesson } from '../../types/lesson';

export interface TutorChatPanelProps {
  currentLesson?: TutorLesson | null;
  currentStep?: LessonStep | null;
  currentStepIndex?: number;
  totalSteps?: number;
}

const QUICK_ACTIONS = [
  { id: 'slower', label: 'Giải thích chậm hơn' },
  { id: 'fatigue', label: 'Mình bị mỏi tay' },
  { id: 'review', label: 'Nhận xét buổi tập' },
] as const;

function createMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function renderInlineBold(text: string): ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((segment, index) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={index} className="font-semibold text-theme-primary">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{segment}</span>;
  });
}

function FormattedMessageBody({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }
        return (
          <p key={index} className="whitespace-pre-wrap break-words">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Floating "Hỏi gia sư" button and accessible 1:1 AI piano tutor drawer
 * with Gemini BYOK settings, quick action chips, and offline curriculum fallback.
 */
export function TutorChatPanel({
  currentLesson = null,
  currentStep = null,
  currentStepIndex,
  totalSteps,
}: TutorChatPanelProps) {
  const {
    selectedModuleId,
    learnerProfile,
    dailyPlanMinutes,
    activeView,
    practiceLog,
    selectedLessonId,
  } = useAppStore();

  const currentModule = useMemo(
    () => getModuleById(selectedModuleId) ?? ALL_MODULES[0],
    [selectedModuleId],
  );

  const tutorContext = useMemo<TutorContext>(
    () => ({
      module: currentModule,
      learnerProfile,
      dailyPlanMinutes,
      activeView,
      practiceLog,
      currentLesson:
        currentLesson ??
        (activeView === 'lesson' && selectedLessonId
          ? {
              lesson_id: selectedLessonId,
              title: selectedLessonId,
              goal: currentModule.learning_outcomes.rep,
              week: 1,
              steps: [],
            }
          : null),
      currentStep,
      currentStepIndex,
      totalSteps,
    }),
    [
      currentModule,
      learnerProfile,
      dailyPlanMinutes,
      activeView,
      practiceLog,
      currentLesson,
      selectedLessonId,
      currentStep,
      currentStepIndex,
      totalSteps,
    ],
  );

  const [isOpen, setIsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AiTutorSettings>(() => getAiSettings());
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [showDraftKey, setShowDraftKey] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);

  const [messages, setMessages] = useState<TutorChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const refreshSettings = useCallback(() => {
    setSettings(getAiSettings());
  }, []);

  useEffect(() => {
    if (isOpen) {
      refreshSettings();
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length, refreshSettings]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleOpenPanel = () => {
    setIsOpen(true);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleSaveApiKey = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = apiKeyDraft.trim();
    if (!trimmed) {
      setSettingsFeedback('Vui lòng dán API key Gemini trước khi lưu.');
      return;
    }
    const saved = saveApiKey(trimmed);
    refreshSettings();
    setApiKeyDraft('');
    setShowDraftKey(false);
    setSettingsFeedback(
      saved
        ? 'Đã lưu API key an toàn trên trình duyệt của bạn.'
        : 'Trình duyệt đang chặn localStorage; key không thể lưu lâu dài.',
    );
  };

  const handleDeleteApiKey = () => {
    clearApiKey();
    setApiKeyDraft('');
    refreshSettings();
    setSettingsFeedback('Đã xóa API key khỏi trình duyệt.');
  };

  const handleModelChange = (model: GeminiModelId) => {
    saveModel(model);
    refreshSettings();
    setSettingsFeedback(`Đã chuyển sang model ${model}.`);
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const handleClearMessages = () => {
    handleStopStreaming();
    setMessages([]);
  };

  const sendPrompt = useCallback(
    async (rawPrompt: string, kind: 'chat' | 'practice_review' = 'chat') => {
      const prompt = rawPrompt.trim();
      if (!prompt || isStreaming) {
        return;
      }

      const currentSettings = getAiSettings();
      setSettings(currentSettings);

      const userMessage: TutorChatMessage = {
        id: createMessageId(),
        role: 'user',
        text: prompt,
        createdAt: Date.now(),
      };

      const assistantId = createMessageId();

      if (!currentSettings.hasApiKey) {
        const offlineReply =
          kind === 'practice_review'
            ? `${generateOfflinePracticeReview(tutorContext)}\n\n💡 *Gợi ý:* Dán **Gemini API Key miễn phí** từ \`aistudio.google.com\` trong mục **Cài đặt (⚙️)** để gia sư phân tích sâu hơn theo từng buổi tập của bạn.`
            : answerOfflineFromCurriculum(prompt, tutorContext);

        setMessages((prev) => [
          ...prev,
          userMessage,
          {
            id: assistantId,
            role: 'assistant',
            text: offlineReply,
            createdAt: Date.now(),
            source: 'offline',
          },
        ]);
        return;
      }

      const priorMessages = [...messages];
      setMessages((prev) => [
        ...prev,
        userMessage,
        {
          id: assistantId,
          role: 'assistant',
          text: '',
          createdAt: Date.now(),
          source: 'gemini',
        },
      ]);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      try {
        const updateAssistant = (accumulated: string) => {
          setMessages((prev) =>
            prev.map((msg) => (msg.id === assistantId ? { ...msg, text: accumulated } : msg)),
          );
        };

        const finalText =
          kind === 'practice_review'
            ? await streamPracticeSummary({
                context: tutorContext,
                onChunk: updateAssistant,
                abortSignal: controller.signal,
                apiKeyOverride: currentSettings.apiKey,
                modelOverride: currentSettings.model,
              })
            : await streamTutorChatReply({
                userMessage: prompt,
                history: priorMessages,
                context: tutorContext,
                onChunk: updateAssistant,
                abortSignal: controller.signal,
                apiKeyOverride: currentSettings.apiKey,
                modelOverride: currentSettings.model,
              });

        updateAssistant(finalText);
      } catch (error) {
        if (controller.signal.aborted) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId && !msg.text.trim()
                ? { ...msg, text: 'Đã dừng câu trả lời theo yêu cầu của bạn.' }
                : msg,
            ),
          );
        } else {
          const friendlyError = formatGeminiErrorMessage(error);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId
                ? { ...msg, text: friendlyError, isError: true, source: 'gemini' }
                : msg,
            ),
          );
        }
      } finally {
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [isStreaming, messages, tutorContext],
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const prompt = inputValue.trim();
    if (!prompt) {
      return;
    }
    setInputValue('');
    void sendPrompt(prompt, 'chat');
  };

  const handleTextareaKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const prompt = inputValue.trim();
      if (prompt && !isStreaming) {
        setInputValue('');
        void sendPrompt(prompt, 'chat');
      }
    }
  };

  const handleQuickAction = (actionId: (typeof QUICK_ACTIONS)[number]['id'], label: string) => {
    if (actionId === 'review') {
      void sendPrompt(label, 'practice_review');
      return;
    }
    if (actionId === 'fatigue') {
      void sendPrompt(
        'Mình bị mỏi tay hoặc căng cổ tay khi tập đoạn này, gia sư hướng dẫn mình kiểm tra lại tư thế và xử lý an toàn nhé.',
        'chat',
      );
      return;
    }
    void sendPrompt(
      'Giải thích chậm hơn từng bước một cho phần mình đang học và gợi ý cách tập để không vấp nhé.',
      'chat',
    );
  };

  const learnerGreetingName = learnerProfile.name.trim() || 'bạn';

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpenPanel}
          aria-label="Hỏi gia sư"
          aria-expanded={isOpen}
          aria-controls="ai-tutor-drawer"
          className="fixed right-5 bottom-20 z-40 flex min-h-[44px] items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-lg transition-transform hover:scale-[1.02]"
          style={{
            backgroundColor: 'var(--accent-secondary)',
            borderColor: 'var(--accent-secondary)',
            color: '#ffffff',
          }}
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Hỏi gia sư</span>
          <span className="rounded-full bg-black/20 px-2 py-0.5 text-[11px] font-medium">
            {settings.hasApiKey ? 'Gemini' : 'Ngoại tuyến'}
          </span>
        </button>
      )}

      {isOpen && (
        <div
          id="ai-tutor-drawer"
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Gia sư Piano 1:1"
        >
          <div
            className="flex h-full w-full max-w-lg flex-col border-l shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Drawer Header */}
            <header
              className="flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--accent-secondary-soft)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-bold text-theme-primary">
                      Gia sư Piano 1:1
                    </h2>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={
                        settings.hasApiKey
                          ? {
                              backgroundColor: 'var(--status-success-soft)',
                              color: 'var(--status-success)',
                            }
                          : {
                              backgroundColor: 'var(--status-warning-soft)',
                              color: 'var(--status-warning)',
                            }
                      }
                    >
                      {settings.hasApiKey ? 'Gemini AI' : 'Ngoại tuyến'}
                    </span>
                  </div>
                  <p className="truncate text-xs text-theme-muted">
                    {currentModule.module_id}: {currentModule.title}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen((prev) => !prev);
                    setSettingsFeedback(null);
                  }}
                  aria-label="Cài đặt Gemini API Key"
                  aria-expanded={settingsOpen}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors hover:opacity-85"
                  style={{
                    backgroundColor: settingsOpen
                      ? 'var(--accent-primary-soft)'
                      : 'var(--bg-surface-muted)',
                    borderColor: settingsOpen ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    color: settingsOpen ? 'var(--accent-primary)' : 'var(--text-primary)',
                  }}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleClearMessages}
                  aria-label="Xóa cuộc trò chuyện"
                  title="Xóa cuộc trò chuyện"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng khung chat gia sư"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Collapsible Settings Panel */}
            {settingsOpen && (
              <section
                aria-label="Cài đặt Gemini API Key và Model"
                className="border-b px-4 py-4 sm:px-5"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="space-y-3">
                  <div
                    className="flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--status-success-soft)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: 'var(--status-success)' }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold">Bảo mật tuyệt đối trên trình duyệt</p>
                      <p className="text-theme-secondary">
                        API key chỉ được lưu trong{' '}
                        <code className="font-mono-tabular">localStorage</code> trên thiết bị của
                        bạn và gọi trực tiếp tới Gemini API — không gửi về bất kỳ máy chủ trung gian
                        nào.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-theme-secondary">
                    <span>Chưa có key? Tạo key miễn phí tại Google AI Studio:</span>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1 font-semibold underline"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      <span>aistudio.google.com</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  {settings.hasApiKey && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <KeyRound
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--accent-primary)' }}
                          aria-hidden="true"
                        />
                        <span className="text-theme-secondary">Key đang lưu:</span>
                        <code className="font-mono-tabular font-semibold text-theme-primary">
                          {settings.maskedApiKey}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={handleDeleteApiKey}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-opacity hover:opacity-85"
                        style={{
                          backgroundColor: 'var(--status-danger-soft)',
                          color: 'var(--status-danger)',
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xóa key</span>
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleSaveApiKey} className="space-y-2">
                    <label
                      htmlFor="gemini-api-key-input"
                      className="block text-xs font-semibold text-theme-secondary"
                    >
                      {settings.hasApiKey ? 'Thay đổi Gemini API Key' : 'Dán Gemini API Key'}
                    </label>
                    <div className="flex items-stretch gap-2">
                      <div className="relative flex-1">
                        <input
                          id="gemini-api-key-input"
                          type={showDraftKey ? 'text' : 'password'}
                          value={apiKeyDraft}
                          onChange={(event) => setApiKeyDraft(event.target.value)}
                          placeholder="AIza..."
                          autoComplete="off"
                          spellCheck={false}
                          className="font-mono-tabular min-h-[44px] w-full rounded-xl border px-3 pr-11 text-sm text-theme-primary"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-strong)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowDraftKey((prev) => !prev)}
                          aria-label={showDraftKey ? 'Ẩn API key' : 'Hiện API key'}
                          className="absolute top-0 right-0 flex h-[44px] w-[44px] items-center justify-center text-theme-muted hover:text-theme-primary"
                        >
                          {showDraftKey ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <button
                        type="submit"
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Lưu key</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-1">
                    <label
                      htmlFor="gemini-model-select"
                      className="block text-xs font-semibold text-theme-secondary"
                    >
                      Model Gemini
                    </label>
                    <select
                      id="gemini-model-select"
                      value={settings.model}
                      onChange={(event) => handleModelChange(event.target.value as GeminiModelId)}
                      className="min-h-[44px] w-full rounded-xl border px-3 text-sm text-theme-primary"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                      }}
                    >
                      {GEMINI_MODEL_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {settingsFeedback && (
                    <p
                      role="status"
                      className="text-xs font-medium"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      {settingsFeedback}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* Offline Notice Banner (when no key configured & settings closed) */}
            {!settings.hasApiKey && !settingsOpen && (
              <div
                className="flex items-center justify-between gap-3 border-b px-4 py-2.5 text-xs sm:px-5"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="leading-snug">
                  Chế độ ngoại tuyến: đang trả lời trực tiếp từ giáo trình{' '}
                  <strong>{currentModule.module_id}</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="min-h-[44px] shrink-0 rounded-lg px-2.5 font-semibold underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Nhập API key
                </button>
              </div>
            )}

            {/* Message Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {/* Welcome Card */}
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Gia sư đồng hành 1:1</span>
                </div>
                <p className="text-sm leading-relaxed text-theme-primary">
                  Chào <strong>{learnerGreetingName}</strong>! Mình đang theo sát học phần{' '}
                  <strong>
                    {currentModule.module_id} — {currentModule.title}
                  </strong>{' '}
                  (gói {dailyPlanMinutes} phút/ngày). Hãy hỏi mình bất cứ điều gì về thế tay, nhịp
                  phách, tác phẩm đang tập, hoặc bấm nhanh các gợi ý bên dưới nhé.
                </p>
              </div>

              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <div
                    key={message.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className="max-w-[88%] rounded-2xl border px-4 py-3 shadow-xs"
                      style={
                        isUser
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: '#ffffff',
                            }
                          : message.isError
                            ? {
                                backgroundColor: 'var(--status-danger-soft)',
                                borderColor: 'var(--status-danger)',
                                color: 'var(--text-primary)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }
                      }
                    >
                      {message.isError && (
                        <div
                          className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"
                          style={{ color: 'var(--status-danger)' }}
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Lưu ý kết nối</span>
                        </div>
                      )}

                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {message.text}
                        </p>
                      ) : message.text ? (
                        <FormattedMessageBody text={message.text} />
                      ) : (
                        <p className="text-xs italic text-theme-muted">Gia sư đang suy nghĩ...</p>
                      )}
                    </div>
                  </div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Chips & Input Composer */}
            <div
              className="border-t px-4 py-3 sm:px-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div
                className="mb-2.5 flex flex-wrap gap-2"
                role="group"
                aria-label="Gợi ý hỏi nhanh gia sư"
              >
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => handleQuickAction(action.id, action.label)}
                    className="min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors hover:opacity-85 disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-end gap-2">
                <label htmlFor="ai-tutor-chat-input" className="sr-only">
                  Nhập câu hỏi cho gia sư piano
                </label>
                <textarea
                  ref={inputRef}
                  id="ai-tutor-chat-input"
                  rows={2}
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Hỏi về ngón tay, nhịp phách, đoạn đang vấp..."
                  className="min-h-[44px] flex-1 resize-none rounded-xl border px-3 py-2.5 text-sm text-theme-primary"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={handleStopStreaming}
                    aria-label="Dừng trả lời"
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--status-danger)' }}
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!inputValue.trim()}
                    aria-label="Gửi câu hỏi"
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
