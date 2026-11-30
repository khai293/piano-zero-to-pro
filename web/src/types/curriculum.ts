export type StageId = 'STAGE_0' | 'STAGE_1' | 'STAGE_2' | 'STAGE_3' | 'STAGE_4' | 'STAGE_5';

export type ModuleId =
  | 'M01'
  | 'M02'
  | 'M03'
  | 'M04'
  | 'M05'
  | 'M06'
  | 'M07'
  | 'M08'
  | 'M09'
  | 'M10'
  | 'M11'
  | 'M12'
  | 'M13'
  | 'M14A'
  | 'M14B'
  | 'M15'
  | 'M16'
  | 'M17'
  | 'M18'
  | 'M19'
  | 'M20'
  | 'M21'
  | 'M22'
  | 'M23'
  | 'M24';

export type GateId = 'GATE_0' | 'GATE_1' | 'GATE_2' | 'GATE_3' | 'GATE_4' | 'GATE_5';

export type BranchTag = 'CORE' | 'CORE_70' | 'BRANCH_A_CLASSICAL_30' | 'BRANCH_B_MODERN_JAZZ_30';

export type BranchChoice = 'BRANCH_A' | 'BRANCH_B' | 'BOTH';

export type DailyPlanMinutes = 30 | 60 | 90;

export type AppView =
  'today' | 'lesson' | 'onboarding' | 'roadmap' | 'placement' | 'module' | 'gate' | 'vault';

export type PillarKey = 'TECH' | 'READ' | 'REP' | 'THEORY_EAR' | 'REVIEW';

export interface QAAudit {
  status: string;
  score: string;
  notes: string;
}

export interface PostureChecklistItem {
  body_part: string;
  check: string;
}

export interface AntiInjuryPostureChecklist30s {
  duration_seconds: number;
  frequency: string;
  items: PostureChecklistItem[];
}

export interface SpacedRepetitionVaultRules {
  sequence: string;
  promote_rule: string;
  reset_rule: string;
}

/* ===========================
 * Placement Test
 * =========================== */

export interface PlacementRoutingTarget {
  target_stage: StageId;
  target_module: ModuleId;
  reason: string;
}

export interface PlacementNextTest {
  next_test: string;
  condition: string;
}

export interface PlacementTest1Item {
  item_number: number;
  clef: string;
  prompt_staff_position: string;
  expected_note_name_vi: string;
  scientific_pitch: string;
  keyboard_locator_vietnamese: string;
}

export interface PlacementTest1Detail {
  canonical_rule_reference: string;
  staff_and_clef_primer: string[];
  scoring_and_routing_detail: {
    total_items: number;
    target_speed_for_pass: string;
    fail_threshold: string;
    borderline_guidance: string;
    route_if_fail: string;
    route_if_pass: string;
  };
  items_and_answer_key: PlacementTest1Item[];
}

export interface PlacementTestItem {
  test_id: string;
  title: string;
  pillar_tested: string;
  estimated_minutes: number;
  task_description: string;
  beginner_instructions: string[];
  scoring_thresholds: {
    pass_to_next?: string;
    fail_condition?: string;
    route_stage_4?: string;
    route_stage_3?: string;
  };
  routing_rules: {
    on_fail?: PlacementRoutingTarget;
    on_pass?: PlacementNextTest;
    on_muscle_memory_only?: PlacementRoutingTarget;
    on_full_mastery?: PlacementRoutingTarget;
  };
  test_1_detail?: PlacementTest1Detail;
}

export interface PlacementSanityCheck {
  check_id: string;
  title: string;
  purpose: string;
  prompt: string;
  self_check_answer_and_routing: string;
}

export interface PlacementTest {
  test_suite_id: string;
  title: string;
  estimated_duration_minutes: number;
  purpose: string;
  equipment_required: string[];
  general_instructions_for_beginners: string;
  tests: PlacementTestItem[];
  purpose_plain_vietnamese: string;
  rhythm_and_ear_sanity_checks: PlacementSanityCheck[];
  qa_audit: QAAudit;
}

/* ===========================
 * Curriculum Modules (M01–M24)
 * =========================== */

export interface CanonicalSource {
  book_title: string;
  section: string;
}

export interface PillarWeights {
  tech: number;
  read: number;
  theory: number;
  ear: number;
  rep: number;
}

export interface LearningOutcomes {
  tech: string;
  read: string;
  theory: string;
  ear: string;
  rep: string;
}

export interface WeeklyRoadmapEntry {
  week?: number;
  week_range?: string;
  theme: string;
  focus_by_pillar: {
    TECH: string;
    READ: string;
    THEORY: string;
    EAR: string;
    REP: string;
  };
  week_milestone: string;
}

export interface BiomechanicsProtocol {
  laws_applied: string[];
  mechanics_guide_vietnamese: string;
  safety_warning: string;
  posture_checklist: string[];
  anti_injury_posture_checklist_30s: AntiInjuryPostureChecklist30s;
}

export interface EarTrainingDrill {
  drill_name: string;
  instructions: string;
  self_check_answer: string;
}

export interface TheoryAndEar {
  concept_plain_vietnamese: string;
  why_it_matters: string;
  keyboard_drill_5min: string;
  ear_training_drills: EarTrainingDrill[];
}

export interface RepertoireChunk {
  chunk_id: string;
  measures: string;
  practice_order: number;
  bpm_start: number;
  bpm_target: number;
  hs_before_ht: string;
  common_traps_and_fixes: string;
}

export interface RepertoireBreakdownItem {
  piece_name: string;
  total_measures: number;
  time_signature: string;
  key_or_position: string;
  hs_before_ht_protocol: string;
  chunks: RepertoireChunk[];
  piece_level_traps_summary: string[];
}

export interface SightReadingMaterial {
  source: string;
  level_note: string;
  daily_protocol: string;
  target_metrics: {
    bpm: string;
    max_errors: string;
    reading_speed_limit: string;
  };
}

export interface DailyScheduleBlock {
  pillar: string;
  minutes: number;
  bpm_range?: string;
  task: string;
}

export interface DailyScheduleDay {
  day: number;
  total_minutes: number;
  blocks: DailyScheduleBlock[];
}

export interface Plan30MinAdaptation {
  total_minutes: number;
  structure_per_part_5A: string;
  weekday_allocation_days_1_to_6: {
    total_minutes: number;
    TECH: string;
    READ: string;
    REP: string;
    THEORY_EAR: string;
  };
  weekend_allocation_day_7: {
    total_minutes: number;
    TECH: string;
    READ: string;
    REP: string;
    THEORY_EAR: string;
    REVIEW: string;
  };
}

export interface Plan90MinAdaptation {
  total_minutes: number;
  structure_per_part_5A: string;
  detailed_allocation: {
    TECH: string;
    READ: string;
    REP: string;
    THEORY_EAR: string;
    REVIEW: string;
  };
}

export interface DailyPracticeSchedule {
  plan_60_min: DailyScheduleDay[];
  plan_30_min_adaptation: Plan30MinAdaptation;
  plan_90_min_adaptation: Plan90MinAdaptation;
}

export interface BeginnerExecutionNotes {
  target_learner: string;
  setup_before_day_1: string[];
  how_to_use_daily_plan: string[];
}

export interface Stage1ExecutionNotes {
  biomechanics_upgrades_from_stage_0: string[];
  spaced_repetition_transition: string;
}

export interface Stage2ExecutionNotes {
  biomechanics_and_tendinitis_lock: string[];
  spaced_repetition_vault_flow: string;
}

export interface Stage3ExecutionNotes {
  biomechanics_and_branching_guidance: string[];
  spaced_repetition_vault_flow: string;
}

export interface Stage4ExecutionNotes {
  anti_injury_and_endurance_guidance: string[];
  spaced_repetition_vault_flow: string;
}

export interface Stage5ExecutionNotes {
  pro_biomechanics_and_sustainability: string[];
  spaced_repetition_vault_flow: string;
}

export interface MasteryGateCriterion {
  metric: string;
  threshold: string;
}

export interface CurriculumModule {
  module_id: ModuleId;
  stage_id: StageId;
  branch?: BranchTag | string;
  title: string;
  abrsm_equivalent: string;
  estimated_weeks: number;
  canonical_sources: CanonicalSource[];
  pillar_weights: PillarWeights;
  learning_outcomes: LearningOutcomes;
  weekly_roadmap: WeeklyRoadmapEntry[];
  biomechanics_protocol: BiomechanicsProtocol;
  theory_and_ear: TheoryAndEar;
  repertoire_breakdown: RepertoireBreakdownItem[];
  sight_reading_material: SightReadingMaterial;
  daily_practice_schedule: DailyPracticeSchedule;
  beginner_execution_notes?: BeginnerExecutionNotes;
  stage_1_execution_notes?: Stage1ExecutionNotes;
  stage_2_execution_notes?: Stage2ExecutionNotes;
  stage_3_execution_notes?: Stage3ExecutionNotes;
  stage_4_execution_notes?: Stage4ExecutionNotes;
  stage_5_execution_notes?: Stage5ExecutionNotes;
  glossary_first_use_vietnamese: Record<string, string>;
  mastery_gate_criteria: MasteryGateCriterion[];
  qa_audit: QAAudit;
}

/* ===========================
 * Mastery Gates (GATE_0..GATE_5)
 * =========================== */

export interface GateCriterion {
  criterion_id: string;
  name: string;
  requirement: string;
  quantitative_threshold: string;
}

export interface GateRubricItem {
  check_item: string;
  pass_condition: string;
  remediation_if_fail: string;
}

export interface GateReadinessSummaryItem {
  criterion: string;
  requirement: string;
}

export interface StandardGate {
  gate_id: Exclude<GateId, 'GATE_3'>;
  stage_id: Exclude<StageId, 'STAGE_3'>;
  title: string;
  passing_rule: string;
  criteria: GateCriterion[];
  self_check_rubric: GateRubricItem[];
  practice_readiness_summary?: GateReadinessSummaryItem[];
  practice_readiness?: {
    gate_id: string;
    pass_criteria_summary: GateReadinessSummaryItem[];
    spaced_repetition_vault_rules: SpacedRepetitionVaultRules;
  };
  spaced_repetition_vault_rules?: SpacedRepetitionVaultRules;
  anti_injury_posture_checklist_30s: AntiInjuryPostureChecklist30s;
  qa_audit: QAAudit;
}

export interface Gate3BranchSection {
  branch_id: 'BRANCH_A' | 'BRANCH_B';
  branch_name: string;
  criteria: GateCriterion[];
  self_check_rubric: GateRubricItem[];
}

export interface Gate3Branching {
  gate_id: 'GATE_3';
  stage_id: 'STAGE_3';
  title: string;
  passing_rule: string;
  common_requirement: GateCriterion;
  branch_a_classical: Gate3BranchSection;
  branch_b_modern_jazz: Gate3BranchSection;
  practice_readiness: {
    gate_id: 'GATE_3';
    pass_criteria_by_branch: {
      branch_a_classical: {
        branch_name: string;
        performance_requirement: string;
        analysis_requirement: string;
      };
      branch_b_modern_jazz: {
        branch_name: string;
        performance_requirement: string;
        analysis_requirement: string;
      };
    };
    spaced_repetition_vault_rules: SpacedRepetitionVaultRules;
  };
  anti_injury_posture_checklist_30s: AntiInjuryPostureChecklist30s;
  qa_audit: QAAudit;
}

export type AnyGate = StandardGate | Gate3Branching;

/* ===========================
 * Master Progress Tracker & Vault
 * =========================== */

export interface ModuleCatalogItem {
  module_id: ModuleId;
  stage_id: StageId;
  branch: BranchTag | string;
  title: string;
  abrsm_equivalent: string;
  estimated_weeks: number;
  gate_id: GateId;
}

export interface MilestoneVaultRepertoireItem {
  vault_id: string;
  module_id: ModuleId;
  gate_id: GateId;
  stage_id: StageId;
  piece_name: string;
  target_bpm: string;
  vault_entry_rule: string;
}

export interface DailyMatrixPackageBlock {
  pillar: PillarKey;
  minutes: number;
  weekend_minutes?: number;
  note: string;
}

export interface DailyMatrixPackage {
  total_minutes: number;
  blocks: DailyMatrixPackageBlock[];
}

export interface MasterTrackerAndVault {
  tracker_id: string;
  title: string;
  total_modules_count: number;
  note_on_branching: string;
  canonical_24_module_catalog: ModuleCatalogItem[];
  milestone_vault_repertoire: MilestoneVaultRepertoireItem[];
  daily_time_matrix_part_5A: {
    description: string;
    packages: {
      plan_30_min: DailyMatrixPackage;
      plan_60_min: DailyMatrixPackage;
      plan_90_min: DailyMatrixPackage;
    };
  };
  spaced_repetition_engine_part_5B: {
    intervals_days: number[];
    cycle_formula: string;
    promotion_rule: {
      condition: string;
      action: string;
    };
    reset_rule: {
      condition: string;
      action: string;
    };
    metronome_3x_rule: {
      step_up: string;
      step_down: string;
    };
  };
  webapp_database_tracking_schema: Record<string, unknown>;
  qa_audit: QAAudit;
}

/* ===========================
 * App Runtime & Vault State Types
 * =========================== */

export type VaultIntervalDay = 1 | 3 | 7 | 14 | 30;

export type VaultItemStatus = 'ACTIVE_CYCLE' | 'MASTERED_30_DAY' | 'RESET_CHUNK_REPAIR';

export interface VaultPieceEntry {
  id: string;
  vaultId?: string;
  moduleId: ModuleId | string;
  stageId: StageId;
  gateId?: GateId;
  pieceTitle: string;
  targetBpm: string;
  enteredDate: string;
  currentIntervalDay: VaultIntervalDay;
  nextReviewDate: string;
  lastRunErrors: number;
  lastStumblingSpots: number;
  resetCount: number;
  status: VaultItemStatus;
  isCustom?: boolean;
}

export interface PlacementResultRecord {
  completedAt: string;
  recommendedStage: StageId;
  recommendedModuleId: ModuleId;
  test1Correct: number;
  test1TotalSeconds: number;
  test1AvgSeconds: number;
  highestTestPassed: number;
  notes?: string;
}

export interface StageMetadata {
  stageId: StageId;
  label: string;
  subtitle: string;
  abrsmEquivalent: string;
  gateId: GateId;
  moduleIds: ModuleId[];
  estimatedWeeksTotal: number;
}
