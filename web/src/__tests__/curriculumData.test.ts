import { describe, expect, it } from 'vitest';
import {
  ALL_GATES,
  ALL_MODULES,
  MASTER_TRACKER,
  PLACEMENT_TEST,
  STAGES_METADATA,
  getGateById,
  getModuleById,
  getModulesByStage,
  isGate3Branching,
  isStandardGate,
} from '../data/curriculumLoader';
import type { StageId } from '../types/curriculum';
import { parseScientificPitch } from '../utils/audio';

const VALID_STAGES: StageId[] = ['STAGE_0', 'STAGE_1', 'STAGE_2', 'STAGE_3', 'STAGE_4', 'STAGE_5'];

describe('Curriculum JSON Data Integrity (33 files)', () => {
  it('syncs and loads all 33 canonical JSON files', () => {
    const jsonModules = import.meta.glob('../data/json/*.json', { eager: true });
    const jsonFiles = Object.keys(jsonModules);

    expect(jsonFiles).toHaveLength(33);
    expect(ALL_MODULES).toHaveLength(25);
    expect(ALL_GATES).toHaveLength(6);
    expect(PLACEMENT_TEST.test_suite_id).toBeTruthy();
    expect(MASTER_TRACKER.tracker_id).toBeTruthy();
  });

  it('validates every module stage, pillar weights (sum = 100), and 7x60-min daily plan', () => {
    const stageMap = new Map(STAGES_METADATA.map((stage) => [stage.stageId, stage]));

    for (const mod of ALL_MODULES) {
      expect(VALID_STAGES).toContain(mod.stage_id);
      const stageMeta = stageMap.get(mod.stage_id);
      expect(stageMeta).toBeDefined();
      expect(stageMeta?.moduleIds).toContain(mod.module_id);
      expect(mod.estimated_weeks).toBeGreaterThan(0);
      expect(mod.abrsm_equivalent.trim().length).toBeGreaterThan(0);

      const { tech, read, theory, ear, rep } = mod.pillar_weights;
      expect(tech + read + theory + ear + rep).toBe(100);

      const plan60 = mod.daily_practice_schedule.plan_60_min;
      expect(plan60).toHaveLength(7);

      plan60.forEach((dayEntry, idx) => {
        expect(dayEntry.day).toBe(idx + 1);
        expect(dayEntry.total_minutes).toBe(60);
        const blocksSum = dayEntry.blocks.reduce((sum, block) => sum + block.minutes, 0);
        expect(blocksSum).toBe(60);
      });
    }
  });

  it('resolves all stage groupings and lookup helpers accurately', () => {
    expect(getModuleById('M01')?.stage_id).toBe('STAGE_0');
    expect(getModuleById('M14A')?.branch).toBe('BRANCH_A_CLASSICAL_30');
    expect(getModuleById('M14B')?.branch).toBe('BRANCH_B_MODERN_JAZZ_30');
    expect(getModuleById('M24')?.stage_id).toBe('STAGE_5');

    expect(getModulesByStage('STAGE_0').map((m) => m.module_id)).toEqual(['M01', 'M02', 'M03']);
    expect(getModulesByStage('STAGE_3').map((m) => m.module_id)).toEqual([
      'M12',
      'M13',
      'M14A',
      'M14B',
      'M15',
    ]);
  });

  it('validates GATE_0 through GATE_5 including GATE_3 branching structure', () => {
    for (const gate of ALL_GATES) {
      expect(VALID_STAGES).toContain(gate.stage_id);
      expect(getGateById(gate.gate_id)).toBe(gate);
      expect(gate.anti_injury_posture_checklist_30s.items.length).toBeGreaterThan(0);

      if (gate.gate_id === 'GATE_3') {
        expect(isGate3Branching(gate)).toBe(true);
        expect(isStandardGate(gate)).toBe(false);
        if (isGate3Branching(gate)) {
          expect(gate.common_requirement.criterion_id).toBeTruthy();
          expect(gate.branch_a_classical.branch_id).toBe('BRANCH_A');
          expect(gate.branch_a_classical.criteria.length).toBeGreaterThan(0);
          expect(gate.branch_b_modern_jazz.branch_id).toBe('BRANCH_B');
          expect(gate.branch_b_modern_jazz.criteria.length).toBeGreaterThan(0);
        }
      } else {
        expect(isStandardGate(gate)).toBe(true);
        expect(isGate3Branching(gate)).toBe(false);
        if (isStandardGate(gate)) {
          expect(gate.criteria.length).toBeGreaterThan(0);
          expect(gate.self_check_rubric.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('validates Placement Test 5 stages and 20 valid scientific pitch items', () => {
    expect(PLACEMENT_TEST.tests).toHaveLength(5);
    expect(PLACEMENT_TEST.rhythm_and_ear_sanity_checks).toHaveLength(3);

    const test1Items = PLACEMENT_TEST.tests[0]?.test_1_detail?.items_and_answer_key ?? [];
    expect(test1Items).toHaveLength(20);

    for (const item of test1Items) {
      const parsed = parseScientificPitch(item.scientific_pitch);
      expect(parsed).not.toBeNull();
      expect(item.keyboard_locator_vietnamese.trim().length).toBeGreaterThan(0);
    }

    expect(PLACEMENT_TEST.tests[0]?.routing_rules.on_fail?.target_module).toBe('M01');
    expect(PLACEMENT_TEST.tests[1]?.routing_rules.on_fail?.target_module).toBe('M04');
    expect(PLACEMENT_TEST.tests[2]?.routing_rules.on_fail?.target_module).toBe('M08');
    expect(PLACEMENT_TEST.tests[3]?.routing_rules.on_fail?.target_module).toBe('M08');
    expect(PLACEMENT_TEST.tests[4]?.routing_rules.on_muscle_memory_only?.target_module).toBe('M12');
    expect(PLACEMENT_TEST.tests[4]?.routing_rules.on_full_mastery?.target_module).toBe('M16');
  });

  it('validates Master Progress Tracker catalog and Spaced Repetition Vault rules', () => {
    expect(MASTER_TRACKER.canonical_24_module_catalog).toHaveLength(25);
    expect(MASTER_TRACKER.milestone_vault_repertoire.length).toBeGreaterThanOrEqual(20);
    expect(MASTER_TRACKER.spaced_repetition_engine_part_5B.intervals_days).toEqual([
      1, 3, 7, 14, 30,
    ]);
  });
});
