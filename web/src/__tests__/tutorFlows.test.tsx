import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TutorChatPanel } from '../components/ai/TutorChatPanel';
import { LessonPlayer } from '../components/tutor/LessonPlayer';
import { OnboardingView } from '../components/tutor/OnboardingView';
import { TodayView } from '../components/tutor/TodayView';
import { LESSON_FILES_BY_MODULE, getLessonsForModule } from '../data/lessonLoader';
import { AppProvider, useAppStore } from '../state/useAppStore';

vi.mock('../hooks/useMicListener', () => ({
  useMicListener: () => ({
    state: 'unsupported' as const,
    level: 0,
    lastNote: null,
    chroma: new Array<number>(12).fill(0),
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
    subscribeNote: vi.fn(() => () => {}),
    setTuningOffsetCents: vi.fn(),
  }),
}));

function StoreStateProbe() {
  const { activeView, learnerProfile, dailyPlanMinutes, selectedModuleId, selectedLessonId } =
    useAppStore();
  return (
    <div data-testid="store-probe">
      {`${activeView}|${learnerProfile.onboarded}|${learnerProfile.name}|${dailyPlanMinutes}|${selectedModuleId}|${selectedLessonId ?? 'none'}`}
    </div>
  );
}

describe('1:1 Tutor Flows (Onboarding, TodayView, LessonPlayer, TutorChatPanel)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('completes OnboardingView steps 1 to 4 with mic unsupported notice and saves profile', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppProvider>
        <OnboardingView />
        <StoreStateProbe />
      </AppProvider>,
    );

    expect(
      screen.getByRole('heading', { name: /Thiết lập phòng tập của bạn/i }),
    ).toBeInTheDocument();

    // Step 1: enter name
    const nameInput = screen.getByRole('textbox');
    fireEvent.change(nameInput, { target: { value: 'Minh' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 2: select piano type -> continue
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 3: mic unsupported warning callout visible
    expect(screen.getByText(/start-piano\.bat/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 4: choose 30 minutes & start from M01
    fireEvent.click(screen.getByRole('button', { name: /30 phút/i }));
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu từ M01/i }));

    expect(screen.getByTestId('store-probe')).toHaveTextContent('today|true|Minh|30|M01|none');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('renders TodayView with recommended module, daily plan, and launches lesson', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppProvider>
        <TodayView
          lessonFilesByModule={LESSON_FILES_BY_MODULE}
          getLessonsForModule={getLessonsForModule}
        />
        <StoreStateProbe />
      </AppProvider>,
    );

    expect(screen.getByText(/Chào bạn, cùng ngồi vào đàn nhé!/i)).toBeInTheDocument();
    expect(screen.getByText(/M01 —/i)).toBeInTheDocument();
    expect(screen.getByText(/Kế hoạch hôm nay \(60 phút\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục bài học/i }));
    expect(screen.getByTestId('store-probe')).toHaveTextContent('lesson|false|');
    expect(screen.getByTestId('store-probe')).toHaveTextContent('M01_L01');

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('steps through LessonPlayer (M01_L01) using manual fallback when mic is unsupported', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const m01File = getLessonsForModule('M01');
    expect(m01File).toBeDefined();
    const firstLesson = m01File!.lessons[0];

    render(
      <AppProvider>
        <LessonPlayer
          moduleId="M01"
          lessonId={firstLesson.lesson_id}
          lessonFile={m01File}
          getLessonsForModule={getLessonsForModule}
        />
      </AppProvider>,
    );

    let sawUnsupportedBanner = false;
    let manualFallbacksClicked = 0;

    for (let idx = 0; idx < firstLesson.steps.length; idx += 1) {
      const step = firstLesson.steps[idx];

      if (step.type === 'play_notes' || step.type === 'play_chord' || step.type === 'rhythm_tap') {
        expect(screen.getByText(/start-piano\.bat/i)).toBeInTheDocument();
        sawUnsupportedBanner = true;
        fireEvent.click(screen.getByRole('button', { name: /Mình đã đàn đúng ✓/i }));
        manualFallbacksClicked += 1;
      } else if (step.type === 'quiz') {
        fireEvent.click(screen.getByRole('button', { name: step.options[step.correctIndex] }));
        expect(screen.getByText('Chính xác!')).toBeInTheDocument();
      } else if (step.type === 'timer_practice') {
        expect(screen.getByText(/Quy tắc Metronome 3x/i)).toBeInTheDocument();
      } else if (step.type === 'reflect') {
        fireEvent.click(screen.getByRole('button', { name: /5 ★/i }));
      }

      if (idx + 1 < firstLesson.steps.length) {
        fireEvent.click(screen.getByRole('button', { name: /Bước tiếp theo/i }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: /Hoàn thành bài học/i }));
      }
    }

    expect(sawUnsupportedBanner).toBe(true);
    expect(manualFallbacksClicked).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Hoàn thành bài học!/i)).toBeInTheDocument();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('renders TutorChatPanel floating trigger, opens drawer, and answers offline', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppProvider>
        <TutorChatPanel />
      </AppProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Hỏi gia sư/i }));
    expect(screen.getByRole('button', { name: /Mình bị mỏi tay/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Mình bị mỏi tay/i }));
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
