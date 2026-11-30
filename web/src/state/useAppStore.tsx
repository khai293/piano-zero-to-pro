import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MASTER_TRACKER } from '../data/curriculumLoader';
import type {
  AppView,
  BranchChoice,
  DailyPlanMinutes,
  GateId,
  ModuleId,
  PlacementResultRecord,
  StageId,
  VaultPieceEntry,
} from '../types/curriculum';
import { applyVaultEvaluation, getTodayIsoDate, type VaultReviewMetrics } from '../utils/vault';

export type ThemeMode = 'light' | 'dark';

export type PianoType = 'acoustic' | 'digital_no_midi';

export interface LearnerProfile {
  name: string;
  pianoType: PianoType;
  onboarded: boolean;
}

export interface LessonProgressEntry {
  completedStepIds: string[];
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  lastVisited: string;
}

export interface PracticeLogEntry {
  date: string;
  moduleId: ModuleId;
  lessonId?: string;
  minutes: number;
  selfRating?: number;
  notes?: string;
}

export interface TutorSettings {
  voiceEnabled: boolean;
  voiceRate: number;
  micTuningOffsetCents: number;
}

export interface PersistedAppState {
  theme: ThemeMode;
  activeView: AppView;
  selectedModuleId: ModuleId;
  selectedGateId: GateId;
  selectedLessonId: string | null;
  stage3Branch: BranchChoice;
  dailyPlanMinutes: DailyPlanMinutes;
  completedModuleIds: ModuleId[];
  completedGateIds: GateId[];
  moduleOutcomeChecks: Record<string, Record<string, boolean>>;
  gateRubricChecks: Record<string, Record<string, boolean>>;
  postureChecklistChecks: Record<string, boolean>;
  placementResult: PlacementResultRecord | null;
  vaultItems: VaultPieceEntry[];
  learnerProfile: LearnerProfile;
  lessonProgress: Record<string, LessonProgressEntry>;
  practiceLog: PracticeLogEntry[];
  tutorSettings: TutorSettings;
}

export type { VaultReviewMetrics };

export interface AppStoreContextValue extends PersistedAppState {
  toolkitOpen: boolean;
  toolkitTargetBpm: number;
  setToolkitOpen: (open: boolean) => void;
  launchMetronomeAtBpm: (bpm: number) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setActiveView: (view: AppView) => void;
  setSelectedModuleId: (moduleId: ModuleId) => void;
  openModule: (moduleId: ModuleId) => void;
  setSelectedGateId: (gateId: GateId) => void;
  openGate: (gateId: GateId) => void;
  setSelectedLessonId: (lessonId: string | null) => void;
  openLesson: (moduleId: ModuleId, lessonId: string) => void;
  setStage3Branch: (branch: BranchChoice) => void;
  setDailyPlanMinutes: (minutes: DailyPlanMinutes) => void;
  toggleModuleCompleted: (moduleId: ModuleId) => void;
  markModuleCompleted: (moduleId: ModuleId, completed?: boolean) => void;
  toggleGateCompleted: (gateId: GateId) => void;
  markGateCompleted: (gateId: GateId, completed?: boolean) => void;
  toggleOutcomeCheck: (moduleId: ModuleId | string, outcomeKey: string) => void;
  toggleGateRubricCheck: (gateId: GateId | string, itemKey: string) => void;
  togglePostureCheck: (checkKey: string) => void;
  resetPostureChecks: () => void;
  setPlacementResult: (result: PlacementResultRecord) => void;
  clearPlacementResult: () => void;
  activateMilestoneVaultPiece: (vaultId: string) => void;
  addCustomVaultPiece: (input: {
    pieceTitle: string;
    moduleId: ModuleId | string;
    stageId?: StageId;
    targetBpm?: string;
  }) => void;
  recordVaultReview: (itemId: string, metrics: VaultReviewMetrics) => void;
  promoteVaultItem: (itemId: string) => void;
  resetVaultItem: (itemId: string) => void;
  removeVaultItem: (itemId: string) => void;
  setLearnerProfile: (profile: LearnerProfile) => void;
  updateLearnerProfile: (partial: Partial<LearnerProfile>) => void;
  completeOnboarding: (nextView?: AppView) => void;
  markStepCompleted: (lessonId: string, stepId: string) => void;
  completeLesson: (lessonId: string, stars: 0 | 1 | 2 | 3) => void;
  resetLessonProgress: (lessonId: string) => void;
  logPracticeSession: (entry: Omit<PracticeLogEntry, 'date'> & { date?: string }) => void;
  updateTutorSettings: (partial: Partial<TutorSettings>) => void;
  resetAllProgress: () => void;
}

const STORAGE_KEY = 'piano_zero_to_pro_state_v1';

function createInitialVaultItems(): VaultPieceEntry[] {
  const today = getTodayIsoDate();
  const initialIds = new Set(['V_01']);
  return MASTER_TRACKER.milestone_vault_repertoire
    .filter((item) => initialIds.has(item.vault_id))
    .map((item) => ({
      id: `milestone-${item.vault_id}`,
      vaultId: item.vault_id,
      moduleId: item.module_id,
      stageId: item.stage_id,
      gateId: item.gate_id,
      pieceTitle: item.piece_name,
      targetBpm: item.target_bpm,
      enteredDate: today,
      currentIntervalDay: 1,
      nextReviewDate: today,
      lastRunErrors: 0,
      lastStumblingSpots: 0,
      resetCount: 0,
      status: 'ACTIVE_CYCLE',
      isCustom: false,
    }));
}

function createDefaultState(): PersistedAppState {
  return {
    theme: 'light',
    activeView: 'onboarding',
    selectedModuleId: 'M01',
    selectedGateId: 'GATE_0',
    selectedLessonId: null,
    stage3Branch: 'BRANCH_A',
    dailyPlanMinutes: 60,
    completedModuleIds: [],
    completedGateIds: [],
    moduleOutcomeChecks: {},
    gateRubricChecks: {},
    postureChecklistChecks: {},
    placementResult: null,
    vaultItems: createInitialVaultItems(),
    learnerProfile: {
      name: '',
      pianoType: 'digital_no_midi',
      onboarded: false,
    },
    lessonProgress: {},
    practiceLog: [],
    tutorSettings: {
      voiceEnabled: false,
      voiceRate: 1,
      micTuningOffsetCents: 0,
    },
  };
}

function loadPersistedState(): PersistedAppState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return fallback;
    }
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const learnerProfile: LearnerProfile = {
      name: parsed.learnerProfile?.name ?? fallback.learnerProfile.name,
      pianoType: parsed.learnerProfile?.pianoType ?? fallback.learnerProfile.pianoType,
      onboarded: Boolean(parsed.learnerProfile?.onboarded),
    };
    const tutorSettings: TutorSettings = {
      voiceEnabled: parsed.tutorSettings?.voiceEnabled ?? fallback.tutorSettings.voiceEnabled,
      voiceRate: parsed.tutorSettings?.voiceRate ?? fallback.tutorSettings.voiceRate,
      micTuningOffsetCents:
        parsed.tutorSettings?.micTuningOffsetCents ?? fallback.tutorSettings.micTuningOffsetCents,
    };
    const defaultViewForProfile: AppView = learnerProfile.onboarded ? 'today' : 'onboarding';
    return {
      ...fallback,
      ...parsed,
      activeView: parsed.activeView ?? defaultViewForProfile,
      selectedLessonId: parsed.selectedLessonId ?? null,
      completedModuleIds: Array.isArray(parsed.completedModuleIds)
        ? parsed.completedModuleIds
        : fallback.completedModuleIds,
      completedGateIds: Array.isArray(parsed.completedGateIds)
        ? parsed.completedGateIds
        : fallback.completedGateIds,
      moduleOutcomeChecks: parsed.moduleOutcomeChecks ?? fallback.moduleOutcomeChecks,
      gateRubricChecks: parsed.gateRubricChecks ?? fallback.gateRubricChecks,
      postureChecklistChecks: parsed.postureChecklistChecks ?? fallback.postureChecklistChecks,
      vaultItems: Array.isArray(parsed.vaultItems) ? parsed.vaultItems : fallback.vaultItems,
      learnerProfile,
      lessonProgress: parsed.lessonProgress ?? fallback.lessonProgress,
      practiceLog: Array.isArray(parsed.practiceLog) ? parsed.practiceLog : fallback.practiceLog,
      tutorSettings,
    };
  } catch {
    return fallback;
  }
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedAppState>(() => loadPersistedState());
  const [toolkitOpen, setToolkitOpen] = useState<boolean>(false);
  const [toolkitTargetBpm, setToolkitTargetBpm] = useState<number>(76);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', state.theme === 'dark');
    }
  }, [state.theme]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const storage = window.localStorage;
      if (storage) {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota or file:// security restrictions
    }
  }, [state]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const setActiveView = useCallback((activeView: AppView) => {
    setState((prev) => ({ ...prev, activeView }));
  }, []);

  const setSelectedModuleId = useCallback((selectedModuleId: ModuleId) => {
    setState((prev) => ({ ...prev, selectedModuleId }));
  }, []);

  const openModule = useCallback((selectedModuleId: ModuleId) => {
    setState((prev) => ({
      ...prev,
      selectedModuleId,
      activeView: 'module',
    }));
  }, []);

  const setSelectedGateId = useCallback((selectedGateId: GateId) => {
    setState((prev) => ({ ...prev, selectedGateId }));
  }, []);

  const openGate = useCallback((selectedGateId: GateId) => {
    setState((prev) => ({
      ...prev,
      selectedGateId,
      activeView: 'gate',
    }));
  }, []);

  const setStage3Branch = useCallback((stage3Branch: BranchChoice) => {
    setState((prev) => ({ ...prev, stage3Branch }));
  }, []);

  const setDailyPlanMinutes = useCallback((dailyPlanMinutes: DailyPlanMinutes) => {
    setState((prev) => ({ ...prev, dailyPlanMinutes }));
  }, []);

  const toggleModuleCompleted = useCallback((moduleId: ModuleId) => {
    setState((prev) => {
      const exists = prev.completedModuleIds.includes(moduleId);
      const completedModuleIds = exists
        ? prev.completedModuleIds.filter((id) => id !== moduleId)
        : [...prev.completedModuleIds, moduleId];
      return { ...prev, completedModuleIds };
    });
  }, []);

  const markModuleCompleted = useCallback((moduleId: ModuleId, completed = true) => {
    setState((prev) => {
      const exists = prev.completedModuleIds.includes(moduleId);
      if (completed && !exists) {
        return { ...prev, completedModuleIds: [...prev.completedModuleIds, moduleId] };
      }
      if (!completed && exists) {
        return {
          ...prev,
          completedModuleIds: prev.completedModuleIds.filter((id) => id !== moduleId),
        };
      }
      return prev;
    });
  }, []);

  const toggleGateCompleted = useCallback((gateId: GateId) => {
    setState((prev) => {
      const exists = prev.completedGateIds.includes(gateId);
      const completedGateIds = exists
        ? prev.completedGateIds.filter((id) => id !== gateId)
        : [...prev.completedGateIds, gateId];
      return { ...prev, completedGateIds };
    });
  }, []);

  const markGateCompleted = useCallback((gateId: GateId, completed = true) => {
    setState((prev) => {
      const exists = prev.completedGateIds.includes(gateId);
      if (completed && !exists) {
        return { ...prev, completedGateIds: [...prev.completedGateIds, gateId] };
      }
      if (!completed && exists) {
        return {
          ...prev,
          completedGateIds: prev.completedGateIds.filter((id) => id !== gateId),
        };
      }
      return prev;
    });
  }, []);

  const toggleOutcomeCheck = useCallback((moduleId: ModuleId | string, outcomeKey: string) => {
    setState((prev) => {
      const currentModuleChecks = prev.moduleOutcomeChecks[moduleId] ?? {};
      return {
        ...prev,
        moduleOutcomeChecks: {
          ...prev.moduleOutcomeChecks,
          [moduleId]: {
            ...currentModuleChecks,
            [outcomeKey]: !currentModuleChecks[outcomeKey],
          },
        },
      };
    });
  }, []);

  const toggleGateRubricCheck = useCallback((gateId: GateId | string, itemKey: string) => {
    setState((prev) => {
      const currentGateChecks = prev.gateRubricChecks[gateId] ?? {};
      return {
        ...prev,
        gateRubricChecks: {
          ...prev.gateRubricChecks,
          [gateId]: {
            ...currentGateChecks,
            [itemKey]: !currentGateChecks[itemKey],
          },
        },
      };
    });
  }, []);

  const togglePostureCheck = useCallback((checkKey: string) => {
    setState((prev) => ({
      ...prev,
      postureChecklistChecks: {
        ...prev.postureChecklistChecks,
        [checkKey]: !prev.postureChecklistChecks[checkKey],
      },
    }));
  }, []);

  const resetPostureChecks = useCallback(() => {
    setState((prev) => ({ ...prev, postureChecklistChecks: {} }));
  }, []);

  const setPlacementResult = useCallback((placementResult: PlacementResultRecord) => {
    setState((prev) => ({
      ...prev,
      placementResult,
      selectedModuleId: placementResult.recommendedModuleId,
    }));
  }, []);

  const clearPlacementResult = useCallback(() => {
    setState((prev) => ({ ...prev, placementResult: null }));
  }, []);

  const activateMilestoneVaultPiece = useCallback((vaultId: string) => {
    const milestone = MASTER_TRACKER.milestone_vault_repertoire.find(
      (item) => item.vault_id === vaultId,
    );
    if (!milestone) {
      return;
    }
    const today = getTodayIsoDate();
    setState((prev) => {
      if (prev.vaultItems.some((item) => item.vaultId === vaultId)) {
        return prev;
      }
      const nextItem: VaultPieceEntry = {
        id: `milestone-${milestone.vault_id}`,
        vaultId: milestone.vault_id,
        moduleId: milestone.module_id,
        stageId: milestone.stage_id,
        gateId: milestone.gate_id,
        pieceTitle: milestone.piece_name,
        targetBpm: milestone.target_bpm,
        enteredDate: today,
        currentIntervalDay: 1,
        nextReviewDate: today,
        lastRunErrors: 0,
        lastStumblingSpots: 0,
        resetCount: 0,
        status: 'ACTIVE_CYCLE',
        isCustom: false,
      };
      return { ...prev, vaultItems: [nextItem, ...prev.vaultItems] };
    });
  }, []);

  const addCustomVaultPiece = useCallback(
    (input: {
      pieceTitle: string;
      moduleId: ModuleId | string;
      stageId?: StageId;
      targetBpm?: string;
    }) => {
      const trimmedTitle = input.pieceTitle.trim();
      if (!trimmedTitle) {
        return;
      }
      const today = getTodayIsoDate();
      const catalogEntry = MASTER_TRACKER.canonical_24_module_catalog.find(
        (m) => m.module_id === input.moduleId,
      );
      const nextItem: VaultPieceEntry = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        moduleId: input.moduleId,
        stageId: input.stageId ?? catalogEntry?.stage_id ?? 'STAGE_0',
        gateId: catalogEntry?.gate_id,
        pieceTitle: trimmedTitle,
        targetBpm: input.targetBpm?.trim() || '72-80 BPM',
        enteredDate: today,
        currentIntervalDay: 1,
        nextReviewDate: today,
        lastRunErrors: 0,
        lastStumblingSpots: 0,
        resetCount: 0,
        status: 'ACTIVE_CYCLE',
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        vaultItems: [nextItem, ...prev.vaultItems],
      }));
    },
    [],
  );

  const recordVaultReview = useCallback((itemId: string, metrics: VaultReviewMetrics) => {
    const today = getTodayIsoDate();
    setState((prev) => ({
      ...prev,
      vaultItems: prev.vaultItems.map((item) =>
        item.id === itemId ? applyVaultEvaluation(item, metrics, today) : item,
      ),
    }));
  }, []);

  const promoteVaultItem = useCallback((itemId: string) => {
    const today = getTodayIsoDate();
    setState((prev) => ({
      ...prev,
      vaultItems: prev.vaultItems.map((item) =>
        item.id === itemId
          ? applyVaultEvaluation(item, { minorErrors: 0, stumblingSpots: 0 }, today)
          : item,
      ),
    }));
  }, []);

  const resetVaultItem = useCallback((itemId: string) => {
    const today = getTodayIsoDate();
    setState((prev) => ({
      ...prev,
      vaultItems: prev.vaultItems.map((item) =>
        item.id === itemId
          ? applyVaultEvaluation(item, { minorErrors: 2, stumblingSpots: 2 }, today)
          : item,
      ),
    }));
  }, []);

  const removeVaultItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      vaultItems: prev.vaultItems.filter((item) => item.id !== itemId),
    }));
  }, []);

  const launchMetronomeAtBpm = useCallback((bpm: number) => {
    setToolkitTargetBpm(Math.min(220, Math.max(40, Math.round(bpm))));
    setToolkitOpen(true);
  }, []);

  const setSelectedLessonId = useCallback((selectedLessonId: string | null) => {
    setState((prev) => ({ ...prev, selectedLessonId }));
  }, []);

  const openLesson = useCallback((selectedModuleId: ModuleId, lessonId: string) => {
    const today = getTodayIsoDate();
    setState((prev) => {
      const existing = prev.lessonProgress[lessonId] ?? {
        completedStepIds: [],
        completed: false,
        stars: 0 as const,
        lastVisited: today,
      };
      return {
        ...prev,
        selectedModuleId,
        selectedLessonId: lessonId,
        activeView: 'lesson',
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            ...existing,
            lastVisited: today,
          },
        },
      };
    });
  }, []);

  const setLearnerProfile = useCallback((learnerProfile: LearnerProfile) => {
    setState((prev) => ({ ...prev, learnerProfile }));
  }, []);

  const updateLearnerProfile = useCallback((partial: Partial<LearnerProfile>) => {
    setState((prev) => ({
      ...prev,
      learnerProfile: {
        ...prev.learnerProfile,
        ...partial,
      },
    }));
  }, []);

  const completeOnboarding = useCallback((nextView: AppView = 'today') => {
    setState((prev) => ({
      ...prev,
      learnerProfile: {
        ...prev.learnerProfile,
        onboarded: true,
      },
      activeView: nextView,
    }));
  }, []);

  const markStepCompleted = useCallback((lessonId: string, stepId: string) => {
    const today = getTodayIsoDate();
    setState((prev) => {
      const existing = prev.lessonProgress[lessonId] ?? {
        completedStepIds: [],
        completed: false,
        stars: 0 as const,
        lastVisited: today,
      };
      const completedStepIds = existing.completedStepIds.includes(stepId)
        ? existing.completedStepIds
        : [...existing.completedStepIds, stepId];
      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            ...existing,
            completedStepIds,
            lastVisited: today,
          },
        },
      };
    });
  }, []);

  const completeLesson = useCallback((lessonId: string, stars: 0 | 1 | 2 | 3) => {
    const today = getTodayIsoDate();
    setState((prev) => {
      const existing = prev.lessonProgress[lessonId] ?? {
        completedStepIds: [],
        completed: false,
        stars: 0 as const,
        lastVisited: today,
      };
      const bestStars = Math.max(existing.stars, stars) as 0 | 1 | 2 | 3;
      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            ...existing,
            completed: true,
            stars: bestStars,
            lastVisited: today,
          },
        },
      };
    });
  }, []);

  const resetLessonProgress = useCallback((lessonId: string) => {
    setState((prev) => {
      const nextProgress = { ...prev.lessonProgress };
      delete nextProgress[lessonId];
      return { ...prev, lessonProgress: nextProgress };
    });
  }, []);

  const logPracticeSession = useCallback(
    (entry: Omit<PracticeLogEntry, 'date'> & { date?: string }) => {
      const date = entry.date ?? getTodayIsoDate();
      setState((prev) => ({
        ...prev,
        practiceLog: [...prev.practiceLog, { ...entry, date }],
      }));
    },
    [],
  );

  const updateTutorSettings = useCallback((partial: Partial<TutorSettings>) => {
    setState((prev) => ({
      ...prev,
      tutorSettings: {
        ...prev.tutorSettings,
        ...partial,
      },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setState(createDefaultState());
  }, []);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      ...state,
      toolkitOpen,
      toolkitTargetBpm,
      setToolkitOpen,
      launchMetronomeAtBpm,
      setTheme,
      toggleTheme,
      setActiveView,
      setSelectedModuleId,
      openModule,
      setSelectedGateId,
      openGate,
      setSelectedLessonId,
      openLesson,
      setStage3Branch,
      setDailyPlanMinutes,
      toggleModuleCompleted,
      markModuleCompleted,
      toggleGateCompleted,
      markGateCompleted,
      toggleOutcomeCheck,
      toggleGateRubricCheck,
      togglePostureCheck,
      resetPostureChecks,
      setPlacementResult,
      clearPlacementResult,
      activateMilestoneVaultPiece,
      addCustomVaultPiece,
      recordVaultReview,
      promoteVaultItem,
      resetVaultItem,
      removeVaultItem,
      setLearnerProfile,
      updateLearnerProfile,
      completeOnboarding,
      markStepCompleted,
      completeLesson,
      resetLessonProgress,
      logPracticeSession,
      updateTutorSettings,
      resetAllProgress,
    }),
    [
      state,
      toolkitOpen,
      toolkitTargetBpm,
      launchMetronomeAtBpm,
      setTheme,
      toggleTheme,
      setActiveView,
      setSelectedModuleId,
      openModule,
      setSelectedGateId,
      openGate,
      setSelectedLessonId,
      openLesson,
      setStage3Branch,
      setDailyPlanMinutes,
      toggleModuleCompleted,
      markModuleCompleted,
      toggleGateCompleted,
      markGateCompleted,
      toggleOutcomeCheck,
      toggleGateRubricCheck,
      togglePostureCheck,
      resetPostureChecks,
      setPlacementResult,
      clearPlacementResult,
      activateMilestoneVaultPiece,
      addCustomVaultPiece,
      recordVaultReview,
      promoteVaultItem,
      resetVaultItem,
      removeVaultItem,
      setLearnerProfile,
      updateLearnerProfile,
      completeOnboarding,
      markStepCompleted,
      completeLesson,
      resetLessonProgress,
      logPracticeSession,
      updateTutorSettings,
      resetAllProgress,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return ctx;
}
