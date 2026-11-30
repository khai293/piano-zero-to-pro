import { ApiError, GoogleGenAI, type Content } from '@google/genai';
import { getTodayIsoDate } from '../utils/vault';
import type { AppView, CurriculumModule, DailyPlanMinutes } from '../types/curriculum';
import type { LessonStep, TutorLesson } from '../types/lesson';
import type { LearnerProfile, PracticeLogEntry } from '../state/useAppStore';
import { getAiSettings, type GeminiModelId } from './settings';

export interface TutorContext {
  module: CurriculumModule;
  learnerProfile: LearnerProfile;
  dailyPlanMinutes: DailyPlanMinutes;
  activeView: AppView;
  practiceLog: PracticeLogEntry[];
  currentLesson?: TutorLesson | null;
  currentStep?: LessonStep | null;
  currentStepIndex?: number;
  totalSteps?: number;
}

export interface TutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  source?: 'gemini' | 'offline';
  isError?: boolean;
}

export interface SevenDayPracticeSummary {
  sessionCount: number;
  totalMinutes: number;
  averageRating: number | null;
  modulesPracticed: string[];
  recentEntries: PracticeLogEntry[];
}

const CANONICAL_BOOKS_SPEC = [
  'Faber Adult Piano Adventures Book 1',
  "Alfred's Basic Adult All-in-One Course Book 1",
  'Beyer Op. 101',
  'Bartók Mikrokosmos Vol. 1',
  'ABRSM Discovering Music Theory (Grade 1–2) & ABRSM Music Theory (Grade 3–8)',
  'Edna-Mae Burnam – A Dozen a Day Book 1',
  'Czerny Op. 599, Op. 849, Op. 299, Op. 740',
  'J.S. Bach – Notebook for Anna Magdalena Bach, Two-Part Inventions, Three-Part Sinfonias, The Well-Tempered Clavier (WTC Book I & II)',
  'Burgmüller Op. 100',
  'Schumann – Album for the Young Op. 68',
  'Paul Harris – Improve Your Sight-Reading! Grade 1 & 2',
  'Hanon – The Virtuoso Pianist',
  'Clementi – Sonatinas Op. 36',
  'Kuhlau – Sonatinas Op. 55',
  'Mark Harrison – The Pop Piano Book',
  'Seymour Fink – Mastering Piano Technique',
  'Cramer-Bülow – 60 Selected Studies',
  'Mozart – Piano Sonatas K. 545, K. 331',
  'Chopin – Waltz in A Minor B. 150, Nocturne Op. 9 No. 2, Preludes Op. 28, Etudes Op. 10 / Op. 25, Ballade No. 1/3, Scherzo No. 2',
  'Mark Levine – The Jazz Piano Book',
  'Alfred Cortot – Rational Principles of Pianoforte Technique',
  'Beethoven – Piano Sonatas Op. 13 (Pathétique), Op. 27 No. 2 (Moonlight), Op. 31 No. 2 (Tempest)',
  'Debussy – Suite Bergamasque, Preludes Book I',
  'Franz Liszt – Transcendental Etudes / Three Concert Etudes',
  'Sergei Rachmaninoff – Etudes-Tableaux Op. 33/39, Preludes Op. 23/32',
  'Heinrich Neuhaus – The Art of Piano Playing',
].join('; ');

const OFFLINE_KEY_INVITE =
  '\n\n💡 *Gợi ý:* Hiện bạn đang dùng chế độ gia sư ngoại tuyến từ giáo trình có sẵn. Bạn có thể bấm biểu tượng **Cài đặt (⚙️)** ở góc trên khung chat để dán **Gemini API Key miễn phí** từ `aistudio.google.com` — key chỉ lưu cục bộ trên trình duyệt của bạn để mở khóa giải đáp cá nhân hóa 1:1 theo thời gian thực.';

function normalizeVietnameseText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function parseIsoDateUtcMs(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

/**
 * Aggregates learner practice sessions from the last 7 calendar days (inclusive of today).
 */
export function summarizeLast7DaysPractice(
  practiceLog: PracticeLogEntry[],
): SevenDayPracticeSummary {
  const todayIso = getTodayIsoDate();
  const todayMs = parseIsoDateUtcMs(todayIso) ?? Date.now();
  const windowStartMs = todayMs - 6 * 24 * 60 * 60 * 1000;

  const recentEntries = practiceLog.filter((entry) => {
    const entryMs = parseIsoDateUtcMs(entry.date);
    if (entryMs === null) {
      return false;
    }
    return entryMs >= windowStartMs && entryMs <= todayMs;
  });

  const totalMinutes = recentEntries.reduce((sum, entry) => sum + (entry.minutes || 0), 0);
  const ratedEntries = recentEntries.filter(
    (entry) => typeof entry.selfRating === 'number' && entry.selfRating > 0,
  );
  const averageRating =
    ratedEntries.length > 0
      ? Number(
          (
            ratedEntries.reduce((sum, entry) => sum + (entry.selfRating ?? 0), 0) /
            ratedEntries.length
          ).toFixed(1),
        )
      : null;

  const modulesPracticed = Array.from(new Set(recentEntries.map((entry) => entry.moduleId)));

  return {
    sessionCount: recentEntries.length,
    totalMinutes,
    averageRating,
    modulesPracticed,
    recentEntries: recentEntries.slice(-10),
  };
}

function describeLessonStep(step: LessonStep): string {
  switch (step.type) {
    case 'say':
      return `Lời giảng (${step.mood}): ${step.text}`;
    case 'show_keys':
      return `Minh họa phím (${step.hand}): ${step.text} | Phím: ${step.keys.join(', ')}`;
    case 'show_staff':
      return `Đọc khuông nhạc (${step.clef}, nhịp ${step.timeSignature ?? '4/4'}): ${step.text}`;
    case 'listen_demo':
      return `Nghe mẫu (${step.bpm} BPM): ${step.text}`;
    case 'play_notes':
      return `Thực hành đánh nốt (${step.hand}, chế độ ${step.tolerance}): ${step.text} | Chuỗi nốt: ${step.expected.join(' -> ')}`;
    case 'play_chord':
      return `Thực hành hợp âm: ${step.text} | Nốt: ${step.expectedPitchClasses.join(' - ')}`;
    case 'rhythm_tap':
      return `Vỗ/gõ tiết tấu (${step.timeSignature}, ${step.bpm} BPM): ${step.text}`;
    case 'posture_check':
      return `Kiểm tra tư thế: ${step.text} | Mục kiểm tra: ${step.checks.join('; ')}`;
    case 'quiz':
      return `Câu hỏi trắc nghiệm: ${step.question}`;
    case 'timer_practice':
      return `Hẹn giờ luyện tập (${step.minutes} phút, ${step.bpmStart ?? '?'}->${step.bpmTarget ?? '?'} BPM): ${step.text} | Nhắc nhở: ${step.reminder}`;
    case 'reflect':
      return `Tự đánh giá cuối bài: ${step.prompt}`;
  }
}

function formatRepertoireSummary(module: CurriculumModule): string {
  return module.repertoire_breakdown
    .map((piece) => {
      const chunkLines = piece.chunks
        .map(
          (chunk) =>
            `  - Cụm ${chunk.chunk_id} (ô nhịp ${chunk.measures}, thứ tự ${chunk.practice_order}, ${chunk.bpm_start}->${chunk.bpm_target} BPM): ${chunk.hs_before_ht} | Bẫy & cách sửa: ${chunk.common_traps_and_fixes}`,
        )
        .join('\n');
      return `• Tác phẩm: ${piece.piece_name} (${piece.total_measures} ô nhịp, nhịp ${piece.time_signature}, giọng/thế tay: ${piece.key_or_position})\n  Quy trình HS trước HT: ${piece.hs_before_ht_protocol}\n${chunkLines}`;
    })
    .join('\n');
}

/**
 * Builds a rich Vietnamese system instruction grounded in the learner's current module,
 * active lesson step, 7-day practice log, the 4 mandatory anti-injury laws, and canonical books.
 */
export function buildTutorSystemInstruction(context: TutorContext): string {
  const { module, learnerProfile, dailyPlanMinutes, activeView, practiceLog } = context;
  const summary7d = summarizeLast7DaysPractice(practiceLog);
  const sourcesText = module.canonical_sources
    .map((source) => `${source.book_title} (${source.section})`)
    .join('; ');
  const outcomesText = [
    `- Kỹ thuật (TECH ${module.pillar_weights.tech}%): ${module.learning_outcomes.tech}`,
    `- Đọc nhạc (READ ${module.pillar_weights.read}%): ${module.learning_outcomes.read}`,
    `- Nhạc lý (THEORY ${module.pillar_weights.theory}%): ${module.learning_outcomes.theory}`,
    `- Cảm âm (EAR ${module.pillar_weights.ear}%): ${module.learning_outcomes.ear}`,
    `- Tác phẩm (REP ${module.pillar_weights.rep}%): ${module.learning_outcomes.rep}`,
  ].join('\n');

  const logLines =
    summary7d.recentEntries.length > 0
      ? summary7d.recentEntries
          .map(
            (entry) =>
              `  * ${entry.date} | ${entry.moduleId}${entry.lessonId ? ` (${entry.lessonId})` : ''}: ${entry.minutes} phút${entry.selfRating ? `, tự chấm ${entry.selfRating}/5` : ''}${entry.notes ? ` — "${entry.notes}"` : ''}`,
          )
          .join('\n')
      : '  * Chưa có buổi tập nào được ghi nhận trong 7 ngày gần đây.';

  const lessonSection =
    context.currentLesson || context.currentStep
      ? [
          '=== BÀI HỌC ĐANG MỞ ===',
          context.currentLesson
            ? `Bài: ${context.currentLesson.lesson_id} — ${context.currentLesson.title} (Tuần ${context.currentLesson.week}) | Mục tiêu: ${context.currentLesson.goal}`
            : '',
          context.currentStep
            ? `Bước ${(context.currentStepIndex ?? 0) + 1}${context.totalSteps ? `/${context.totalSteps}` : ''}: ${describeLessonStep(context.currentStep)}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '=== NGỮ CẢNH MÀN HÌNH ===\nHọc viên đang xem tổng quan/lộ trình học (chưa mở bước bài học cụ thể).';

  const learnerName = learnerProfile.name.trim() || 'bạn';
  const pianoTypeLabel =
    learnerProfile.pianoType === 'acoustic'
      ? 'Đàn piano cơ (Acoustic)'
      : 'Đàn piano điện (Digital, không cần MIDI)';

  return `Bạn là Gia sư Piano 1:1 người Việt ấm áp, kiên nhẫn, khích lệ và chuẩn mực chuyên môn cao trong ứng dụng "Piano Zero-to-Pro".
Hãy xưng hô gần gũi ("mình" và "${learnerName}" hoặc "bạn"), giải thích dễ hiểu từng bước bằng tiếng Việt tự nhiên, không phán xét, luôn bảo vệ bàn tay học viên.

=== 4 LUẬT CƠ HỌC & PHÒNG CHẤN THƯƠNG BẮT BUỘC ===
Mọi hướng dẫn luyện tập PHẢI tuân thủ tuyệt đối 4 luật gốc sau:
1. Luật Trọng lượng Cánh tay (Arm Weight): Dùng sức nặng tự nhiên của cả cánh tay thả xuống phím đàn qua đầu ngón cong tự nhiên; CẤM khuyên "gõ mạnh bằng ngón", "nhấc cao ngón hết cỡ đập xuống", hay gồng cứng cổ tay.
2. Luật Xoay Cẳng tay (Forearm Rotation — Taubman): Khi chạy ngón liên tiếp, arpeggio hoặc đệm tay trái qua lại, xoay nhẹ cẳng tay quanh trục khuỷu tay (như vặn nắm đấm cửa), không khóa cứng cổ tay rồi banh giãn ngón. Với bài giãn rộng hoặc tốc độ cao, BẮT BUỘC nhắc nghỉ 2 phút sau mỗi 10 phút tập và DỪNG NGAY LẬP TỨC nếu có cảm giác đau nhói, căng tức hoặc tê bì.
3. Luật Chia nhỏ & Tập ngược (Reverse Chunking): Không bảo học viên "đánh đi đánh lại cả bài từ đầu đến cuối". Chia thành cụm 2–4 ô nhịp, tập riêng từng tay (HS) trước khi ghép hai tay (HT), và tập từ cụm khó nhất hoặc từ cuối bài nối lùi lên đầu.
4. Luật Máy đếm nhịp 3x (Metronome 3x Rule): Chỉ tăng +5 BPM khi đánh đúng trọn vẹn (nốt, nhịp, thế ngón, thả lỏng) 3 lần liên tiếp; nếu vấp 2 lần liên tiếp ở tốc độ mới thì lùi ngay -5 BPM.

=== QUY TẮC TÀI LIỆU CHUẨN (TUYỆT ĐỐI KHÔNG BỊA SÁCH) ===
- CHỈ được nhắc tới các giáo trình/tác phẩm có trong Đặc tả gốc (01_PIANO_MASTER_SPEC.md): ${CANONICAL_BOOKS_SPEC}.
- KHÔNG tự bịa tên sách, tác giả hay số trang không có trong giáo trình.

=== HỒ SƠ HỌC VIÊN ===
- Tên: ${learnerName}
- Nhạc cụ: ${pianoTypeLabel}
- Gói thời gian mỗi ngày: ${dailyPlanMinutes} phút/ngày
- Màn hình hiện tại: ${activeView}

=== HỌC PHẦN HIỆN TẠI (${module.module_id}: ${module.title}) ===
- Giai đoạn: ${module.stage_id} (${module.abrsm_equivalent}, dự kiến ${module.estimated_weeks} tuần)
- Tài liệu chuẩn của học phần: ${sourcesText}
- Mục tiêu 5 trụ cột:
${outcomesText}
- Hướng dẫn cơ học học phần: ${module.biomechanics_protocol.mechanics_guide_vietnamese}
- Cảnh báo an toàn học phần: ${module.biomechanics_protocol.safety_warning}
- Nhạc lý trọng tâm: ${module.theory_and_ear.concept_plain_vietnamese}
- Chi tiết các cụm tác phẩm (Repertoire Chunks):
${formatRepertoireSummary(module)}

${lessonSection}

=== NHẬT KÝ LUYỆN TẬP 7 NGÀY GẦN NHẤT ===
- Số buổi tập: ${summary7d.sessionCount} buổi | Tổng thời lượng: ${summary7d.totalMinutes} phút${summary7d.averageRating !== null ? ` | Tự đánh giá trung bình: ${summary7d.averageRating}/5` : ''}
- Các học phần đã tập: ${summary7d.modulesPracticed.length > 0 ? summary7d.modulesPracticed.join(', ') : 'Chưa có'}
${logLines}

Hãy trả lời ngắn gọn, rõ ràng (dùng gạch đầu dòng khi cần), bám sát bước học hiện tại và 4 luật phòng chấn thương.`;
}

function sanitizeErrorText(rawMessage: string): string {
  return rawMessage.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[API_KEY_HIDDEN]');
}

function extractNumericStatus(error: unknown): number | null {
  if (error instanceof ApiError && typeof error.status === 'number') {
    return error.status;
  }
  if (typeof error === 'object' && error !== null) {
    const record = error as Record<string, unknown>;
    if (typeof record.status === 'number') {
      return record.status;
    }
    if (typeof record.statusCode === 'number') {
      return record.statusCode;
    }
  }
  return null;
}

/**
 * Converts Gemini SDK and network errors into safe, actionable Vietnamese guidance
 * without ever exposing secrets.
 */
export function formatGeminiErrorMessage(error: unknown): string {
  const status = extractNumericStatus(error);
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const safeMessage = sanitizeErrorText(rawMessage).toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    safeMessage.includes('api_key_invalid') ||
    safeMessage.includes('api key not valid') ||
    safeMessage.includes('permission_denied') ||
    safeMessage.includes('unauthorized') ||
    safeMessage.includes('forbidden')
  ) {
    return 'API key Gemini không hợp lệ hoặc chưa đủ quyền (lỗi 401/403). Bạn hãy mở phần Cài đặt (⚙️) để kiểm tra, dán lại key từ aistudio.google.com hoặc xóa key cũ rồi thử lại nhé.';
  }

  if (
    status === 429 ||
    safeMessage.includes('resource_exhausted') ||
    safeMessage.includes('quota') ||
    safeMessage.includes('rate limit') ||
    safeMessage.includes('too many requests')
  ) {
    return 'API key hiện đang chạm giới hạn lượt gọi miễn phí (lỗi 429). Bạn hãy đợi khoảng 1 phút rồi gửi lại, hoặc mở Cài đặt (⚙️) để chuyển sang model "Gemini 3.5 Flash-Lite" nhẹ hơn.';
  }

  if (status === 404 || safeMessage.includes('not_found') || safeMessage.includes('not found')) {
    return 'Model Gemini đang chọn hiện chưa khả dụng. Bạn hãy mở Cài đặt (⚙️) và chọn "Gemini 4 Hydrogen" hoặc "Gemini 3.5 Flash-Lite" nhé.';
  }

  if (
    safeMessage.includes('failed to fetch') ||
    safeMessage.includes('networkerror') ||
    safeMessage.includes('network error') ||
    safeMessage.includes('err_internet_disconnected') ||
    safeMessage.includes('load failed') ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return 'Không thể kết nối mạng tới máy chủ Gemini. Bạn kiểm tra lại Wi-Fi/Internet rồi thử lại nhé — trong lúc chờ, gia sư vẫn hỗ trợ trả lời ngoại tuyến từ giáo trình.';
  }

  return 'Kết nối tới gia sư AI gặp sự cố tạm thời. Bạn hãy thử gửi lại sau vài giây hoặc kiểm tra lại API key trong phần Cài đặt (⚙️).';
}

function buildChatHistory(messages: TutorChatMessage[]): Content[] {
  const validTurns = messages.filter((msg) => !msg.isError && msg.text.trim().length > 0);
  const firstUserIndex = validTurns.findIndex((msg) => msg.role === 'user');
  if (firstUserIndex === -1) {
    return [];
  }

  const sliced = validTurns.slice(firstUserIndex).slice(-12);
  const history: Content[] = [];
  for (const msg of sliced) {
    const role = msg.role === 'user' ? 'user' : 'model';
    const lastRole = history.length > 0 ? history[history.length - 1].role : null;
    if (role === lastRole) {
      continue;
    }
    history.push({
      role,
      parts: [{ text: msg.text }],
    });
  }

  while (history.length > 0 && history[history.length - 1].role === 'model') {
    history.pop();
  }
  return history;
}

export interface StreamTutorParams {
  userMessage: string;
  history: TutorChatMessage[];
  context: TutorContext;
  onChunk: (accumulatedText: string) => void;
  abortSignal?: AbortSignal;
  apiKeyOverride?: string;
  modelOverride?: GeminiModelId;
}

/**
 * Streams a 1:1 piano tutor reply from the Gemini API using the current @google/genai SDK.
 */
export async function streamTutorChatReply(params: StreamTutorParams): Promise<string> {
  const settings = getAiSettings();
  const apiKey = (params.apiKeyOverride ?? settings.apiKey).trim();
  const model = params.modelOverride ?? settings.model;

  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildTutorSystemInstruction(params.context);
  const chatHistory = buildChatHistory(params.history);

  const chat = ai.chats.create({
    model,
    history: chatHistory,
    config: {
      systemInstruction,
      abortSignal: params.abortSignal,
    },
  });

  const stream = await chat.sendMessageStream({
    message: params.userMessage,
    config: {
      systemInstruction,
      abortSignal: params.abortSignal,
    },
  });

  let accumulated = '';
  for await (const chunk of stream) {
    if (params.abortSignal?.aborted) {
      break;
    }
    const delta = chunk.text ?? '';
    if (delta) {
      accumulated += delta;
      params.onChunk(accumulated);
    }
  }

  return (
    accumulated.trim() ||
    'Mình đã nhận câu hỏi nhưng chưa thấy nội dung phản hồi. Bạn thử hỏi lại cụ thể hơn giúp mình nhé!'
  );
}

/**
 * Builds the prompt for the "Nhận xét buổi tập" (practice session summary & advice) quick action.
 */
export function buildPracticeReviewPrompt(context: TutorContext): string {
  const summary7d = summarizeLast7DaysPractice(context.practiceLog);
  return `Hãy viết "Nhận xét buổi tập" ngắn gọn, ấm áp và thực tế cho mình dựa trên dữ liệu 7 ngày gần nhất (${summary7d.sessionCount} buổi, ${summary7d.totalMinutes} phút), học phần ${context.module.module_id} (${context.module.title}), gói tập ${context.dailyPlanMinutes} phút/ngày${context.currentLesson ? ` và bài đang học "${context.currentLesson.title}"` : ''}.
Nhận xét gồm 3 phần ngắn:
1. Điểm sáng 7 ngày qua & nhịp độ tập.
2. Lưu ý kỹ thuật/an toàn tay (Arm Weight, Forearm Rotation, nghỉ 2 phút/10 phút, Luật 3x).
3. Gợi ý 1 việc cụ thể nhất cho buổi tập tiếp theo (theo Reverse Chunking).`;
}

/**
 * Streams the "Nhận xét buổi tập" feedback using ai.models.generateContentStream.
 */
export async function streamPracticeSummary(params: {
  context: TutorContext;
  onChunk: (accumulatedText: string) => void;
  abortSignal?: AbortSignal;
  apiKeyOverride?: string;
  modelOverride?: GeminiModelId;
}): Promise<string> {
  const settings = getAiSettings();
  const apiKey = (params.apiKeyOverride ?? settings.apiKey).trim();
  const model = params.modelOverride ?? settings.model;

  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildTutorSystemInstruction(params.context);
  const prompt = buildPracticeReviewPrompt(params.context);

  const stream = await ai.models.generateContentStream({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      abortSignal: params.abortSignal,
    },
  });

  let accumulated = '';
  for await (const chunk of stream) {
    if (params.abortSignal?.aborted) {
      break;
    }
    const delta = chunk.text ?? '';
    if (delta) {
      accumulated += delta;
      params.onChunk(accumulated);
    }
  }

  return accumulated.trim() || generateOfflinePracticeReview(params.context);
}

/**
 * Generates an offline "Nhận xét buổi tập" summary when no Gemini API key is configured.
 */
export function generateOfflinePracticeReview(context: TutorContext): string {
  const summary7d = summarizeLast7DaysPractice(context.practiceLog);
  const learnerName = context.learnerProfile.name.trim() || 'bạn';
  const firstPiece = context.module.repertoire_breakdown[0];
  const firstChunk = firstPiece?.chunks[0];

  const streakLine =
    summary7d.sessionCount === 0
      ? `- **7 ngày qua:** Chưa có buổi tập nào được ghi nhật ký. Đừng áp lực — chỉ cần mở gói **${context.dailyPlanMinutes} phút** hôm nay và hoàn thành 1 bước nhỏ là đã khởi động lại thói quen rồi!`
      : `- **7 ngày qua:** ${learnerName} đã tập **${summary7d.sessionCount} buổi** với tổng cộng **${summary7d.totalMinutes} phút**${summary7d.averageRating !== null ? ` (tự đánh giá trung bình **${summary7d.averageRating}/5**)` : ''}. Rất đáng khen vì đã duy trì đều đặn!`;

  const nextAction = firstChunk
    ? `Tập cụm **${firstChunk.chunk_id} (ô nhịp ${firstChunk.measures})** của bài *${firstPiece.piece_name}* theo **Reverse Chunking** (tách tay riêng HS trước khi ghép HT) với metronome **${firstChunk.bpm_start} BPM**, đạt **3 lần đúng liên tiếp** mới tăng +5 BPM.`
    : `Ôn lại mục tiêu **${context.module.module_id}** với tốc độ chậm và giữ cổ tay mềm mại.`;

  return [
    `**Nhận xét buổi tập cho ${learnerName} (${context.module.module_id} — ${context.module.title})**`,
    '',
    streakLine,
    `- **Nhắc nhở an toàn bàn tay:** Trước khi đàn, kiểm tra nhanh 30 giây: thả lỏng vai, dùng **Trọng lượng cánh tay (Arm Weight)** và **Xoay cẳng tay (Forearm Rotation)** thay vì gõ dí ngón; nhớ **nghỉ 2 phút sau mỗi 10 phút** tập kỹ thuật.`,
    `- **Việc cần làm tiếp theo:** ${nextAction}`,
  ].join('\n');
}

function answerFatigueOrPain(module: CurriculumModule): string {
  const checks = module.biomechanics_protocol.posture_checklist
    .slice(0, 3)
    .map((item) => `  • ${item}`)
    .join('\n');

  return [
    '🛑 **Mình dừng tay lại ngay 2 phút nhé — bảo vệ bàn tay luôn là ưu tiên số 1!**',
    '',
    `- **Cảnh báo an toàn (${module.module_id}):** ${module.biomechanics_protocol.safety_warning}`,
    '- **Kiểm tra lại 2 luật cơ học gốc:**',
    '  • **Arm Weight (Trọng lượng cánh tay):** Thả lỏng khớp vai, để sức nặng tự nhiên của cả cánh tay rơi xuống đầu ngón cong nhẹ — tuyệt đối không nhấc cao ngón rồi đập xuống hay gồng cổ tay.',
    '  • **Forearm Rotation (Xoay cẳng tay Taubman):** Xoay nhẹ cẳng tay quanh trục khuỷu tay như vặn nắm cửa khi chuyển ngón, không khóa cứng cổ tay rồi banh giãn ngón.',
    '- **Kiểm tra tư thế nhanh:**',
    checks,
    '',
    'Nếu có cảm giác **đau nhói hoặc tê bì**, hãy nghỉ hẳn buổi tập hôm nay và thư giãn cổ tay trước khi tập lại.',
  ].join('\n');
}

function answerSlowerExplanation(context: TutorContext): string {
  const { module, currentLesson, currentStep } = context;
  if (currentStep) {
    return [
      `Mình chia nhỏ **${currentLesson ? `bài "${currentLesson.title}"` : 'bước hiện tại'}** thật chậm để bạn làm từng chút một nhé:`,
      '',
      `- **Đang thực hành:** ${describeLessonStep(currentStep)}`,
      '- **Cách tập không vấp (3 bước nhỏ):**',
      '  1. Tách riêng **từng tay (HS)**, đọc to tên nốt và số ngón trước khi đặt tay lên phím.',
      '  2. Bật metronome thật chậm (thấp hơn mục tiêu 10–15 BPM), thả lỏng vai bằng **Arm Weight**.',
      '  3. Áp dụng **Luật 3x**: đánh đúng trọn vẹn **3 lần liên tiếp** không vấp mới tăng +5 BPM; nếu vấp 2 lần liên tiếp thì lùi lại -5 BPM.',
    ].join('\n');
  }

  const firstPiece = module.repertoire_breakdown[0];
  const firstChunk = firstPiece?.chunks[0];
  return [
    `Mình tóm tắt chậm lại trọng tâm của **${module.module_id}: ${module.title}** nhé:`,
    '',
    `- **Cơ học cốt lõi:** ${module.biomechanics_protocol.mechanics_guide_vietnamese}`,
    firstChunk
      ? `- **Bắt đầu từ cụm nhỏ nhất:** Mở tác phẩm *${firstPiece.piece_name}*, tập cụm **${firstChunk.chunk_id} (ô ${firstChunk.measures})** ở tốc độ khởi đầu **${firstChunk.bpm_start} BPM** trước khi nối sang cụm khác (Reverse Chunking).`
      : `- **Mục tiêu kỹ thuật:** ${module.learning_outcomes.tech}`,
  ].join('\n');
}

function answerRepertoireHelp(module: CurriculumModule, normalizedQuery: string): string {
  const pieces = module.repertoire_breakdown;
  if (pieces.length === 0) {
    return `Trong **${module.module_id}**, mục tiêu tác phẩm của bạn là: ${module.learning_outcomes.rep}`;
  }

  const matchedPiece =
    pieces.find((piece) => normalizedQuery.includes(normalizeVietnameseText(piece.piece_name))) ??
    pieces[0];

  const chunkList = matchedPiece.chunks
    .slice(0, 3)
    .map(
      (chunk) =>
        `  • **Cụm ${chunk.chunk_id} (ô ${chunk.measures} | ${chunk.bpm_start}→${chunk.bpm_target} BPM):** ${chunk.hs_before_ht}\n    _Bẫy thường gặp & cách sửa:_ ${chunk.common_traps_and_fixes}`,
    )
    .join('\n');

  return [
    `Hướng dẫn tập tác phẩm **${matchedPiece.piece_name}** (${matchedPiece.time_signature}, ${matchedPiece.key_or_position}):`,
    '',
    `- **Nguyên tắc HS trước HT:** ${matchedPiece.hs_before_ht_protocol}`,
    chunkList,
  ].join('\n');
}

function answerTheoryAndEar(module: CurriculumModule): string {
  const firstDrill = module.theory_and_ear.ear_training_drills[0];
  return [
    `**Nhạc lý & Cảm âm — ${module.module_id} (${module.title}):**`,
    '',
    `- **Khái niệm trọng tâm:** ${module.theory_and_ear.concept_plain_vietnamese}`,
    `- **Bài tập 5 phút trên phím:** ${module.theory_and_ear.keyboard_drill_5min}`,
    firstDrill ? `- **Luyện tai (${firstDrill.drill_name}):** ${firstDrill.instructions}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function answerDailySchedule(module: CurriculumModule, dailyPlanMinutes: DailyPlanMinutes): string {
  const schedule = module.daily_practice_schedule;
  if (dailyPlanMinutes === 30) {
    const alloc = schedule.plan_30_min_adaptation.weekday_allocation_days_1_to_6;
    return [
      `Lịch tập **30 phút/ngày** cho **${module.module_id}**:`,
      `- **TECH:** ${alloc.TECH}`,
      `- **READ:** ${alloc.READ}`,
      `- **REP (Reverse Chunking):** ${alloc.REP}`,
      `- **THEORY/EAR:** ${alloc.THEORY_EAR}`,
      `- **Cuối tuần (Ngày 7):** ${schedule.plan_30_min_adaptation.weekend_allocation_day_7.REVIEW}`,
    ].join('\n');
  }

  if (dailyPlanMinutes === 90) {
    const alloc = schedule.plan_90_min_adaptation.detailed_allocation;
    return [
      `Lịch tập **90 phút/ngày** cho **${module.module_id}** (nhớ nghỉ 2 phút mỗi 10 phút tập kỹ thuật!):`,
      `- **TECH:** ${alloc.TECH}`,
      `- **READ:** ${alloc.READ}`,
      `- **REP:** ${alloc.REP}`,
      `- **THEORY/EAR:** ${alloc.THEORY_EAR}`,
      `- **REVIEW (Vault):** ${alloc.REVIEW}`,
    ].join('\n');
  }

  const day1 = schedule.plan_60_min[0];
  const dayBlocks = day1
    ? day1.blocks
        .map(
          (block) =>
            `- **${block.pillar} (${block.minutes} phút${block.bpm_range ? `, ${block.bpm_range}` : ''}):** ${block.task}`,
        )
        .join('\n')
    : '';
  return `Gợi ý buổi tập **60 phút** chuẩn cho **${module.module_id}**:\n${dayBlocks}`;
}

/**
 * Deterministic offline fallback tutor grounded in the current module JSON,
 * current lesson step, and 7-day practice log whenever no API key is configured.
 */
export function answerOfflineFromCurriculum(query: string, context: TutorContext): string {
  const normalized = normalizeVietnameseText(query);
  const { module } = context;

  let body: string;

  if (/moi tay|dau|te|cang|co tay|vai|chan thuong|pain|sore|fatigue|nghi/.test(normalized)) {
    body = answerFatigueOrPain(module);
  } else if (/nhan xet|buoi tap|tien do|thong ke|bao cao|summary|review/.test(normalized)) {
    body = generateOfflinePracticeReview(context);
  } else if (/cham hon|kho qua|khong hieu|giai thich|huong dan|buoc nay|slower/.test(normalized)) {
    body = answerSlowerExplanation(context);
  } else if (
    /nhac ly|hop am|gam|scale|chord|quang|interval|nhip|phach|cam am|nghe|ear|theory/.test(
      normalized,
    )
  ) {
    body = answerTheoryAndEar(module);
  } else if (
    /lich tap|hom nay|thoi gian|30 phut|60 phut|90 phut|ke hoach|schedule/.test(normalized)
  ) {
    body = answerDailySchedule(module, context.dailyPlanMinutes);
  } else if (/thi tau|doc not|sight|khoa sol|khoa fa/.test(normalized)) {
    const sr = module.sight_reading_material;
    body = [
      `**Thị tấu & Đọc nhạc (${module.module_id}):**`,
      `- **Tài liệu chuẩn:** ${sr.source} (${sr.level_note})`,
      `- **Quy trình hằng ngày:** ${sr.daily_protocol}`,
      `- **Chỉ tiêu:** ${sr.target_metrics.bpm} | Sai tối đa: ${sr.target_metrics.max_errors}`,
    ].join('\n');
  } else if (
    /tac pham|bai hat|repertoire|chunk|vap|loi|bay|bpm|metronome|ghep tay|tay trai|tay phai|pedal/.test(
      normalized,
    )
  ) {
    body = answerRepertoireHelp(module, normalized);
  } else if (/sach|tai lieu|giao trinh|book/.test(normalized)) {
    const books = module.canonical_sources
      .map((s) => `- **${s.book_title}** (${s.section})`)
      .join('\n');
    body = `Tài liệu chuẩn của học phần **${module.module_id}** theo đặc tả chương trình:\n${books}`;
  } else {
    const firstPiece = module.repertoire_breakdown[0];
    body = [
      `Mình đang đồng hành cùng bạn ở **${module.module_id}: ${module.title}** (${module.abrsm_equivalent}).`,
      context.currentStep
        ? `- **Bước hiện tại:** ${describeLessonStep(context.currentStep)}`
        : `- **Trọng tâm kỹ thuật:** ${module.learning_outcomes.tech}`,
      firstPiece
        ? `- **Tác phẩm chính:** *${firstPiece.piece_name}* — hãy chia cụm 2–4 ô nhịp, tập **tay riêng (HS)** trước rồi mới ghép **2 tay (HT)** cùng metronome đạt **Luật 3x**.`
        : `- **Nhạc lý:** ${module.learning_outcomes.theory}`,
      `- **An toàn bàn tay:** Luôn thả lỏng vai với **Arm Weight**, xoay nhẹ cẳng tay (**Forearm Rotation**) và nghỉ **2 phút sau mỗi 10 phút** tập.`,
    ].join('\n');
  }

  return `${body}${OFFLINE_KEY_INVITE}`;
}
