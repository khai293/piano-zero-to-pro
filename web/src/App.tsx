import { TutorChatPanel } from './components/ai/TutorChatPanel';
import { GateView } from './components/gates/GateView';
import { AppShell } from './components/layout/AppShell';
import { ModuleWorkspace } from './components/module/ModuleWorkspace';
import { PlacementTestView } from './components/placement/PlacementTestView';
import { RoadmapView } from './components/roadmap/RoadmapView';
import { PracticeToolkitDrawer } from './components/toolkit/PracticeToolkitDrawer';
import { LessonPlayer } from './components/tutor/LessonPlayer';
import { OnboardingView } from './components/tutor/OnboardingView';
import { TodayView } from './components/tutor/TodayView';
import { SpacedRepetitionVaultView } from './components/vault/SpacedRepetitionVaultView';
import { LESSON_FILES_BY_MODULE, getLessonById, getLessonsForModule } from './data/lessonLoader';
import { AppProvider, useAppStore } from './state/useAppStore';

function ActiveViewRouter() {
  const { activeView } = useAppStore();

  switch (activeView) {
    case 'onboarding':
      return <OnboardingView />;
    case 'today':
      return (
        <TodayView
          lessonFilesByModule={LESSON_FILES_BY_MODULE}
          getLessonsForModule={getLessonsForModule}
        />
      );
    case 'lesson':
      return <LessonPlayer getLessonsForModule={getLessonsForModule} />;
    case 'placement':
      return <PlacementTestView />;
    case 'module':
      return <ModuleWorkspace getLessonsForModule={getLessonsForModule} />;
    case 'gate':
      return <GateView />;
    case 'vault':
      return <SpacedRepetitionVaultView />;
    case 'roadmap':
    default:
      return <RoadmapView />;
  }
}

function ConnectedTutorChatPanel() {
  const { activeView, selectedModuleId, selectedLessonId } = useAppStore();
  const currentLesson =
    activeView === 'lesson' && selectedLessonId
      ? getLessonById(selectedModuleId, selectedLessonId)
      : undefined;

  return <TutorChatPanel currentLesson={currentLesson} />;
}

/**
 * Root application component wiring the curriculum store, layout shell,
 * 1:1 Tutor flows, AI chat drawer, and the persistent Practice Toolkit drawer.
 */
export function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveViewRouter />
      </AppShell>
      <PracticeToolkitDrawer />
      <ConnectedTutorChatPanel />
    </AppProvider>
  );
}

export default App;
