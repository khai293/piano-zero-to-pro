import GATE_0_JSON from './json/GATE_0.json';
import GATE_1_JSON from './json/GATE_1.json';
import GATE_2_JSON from './json/GATE_2.json';
import GATE_3_JSON from './json/GATE_3.json';
import GATE_4_JSON from './json/GATE_4.json';
import GATE_5_JSON from './json/GATE_5.json';
import M01_JSON from './json/M01.json';
import M02_JSON from './json/M02.json';
import M03_JSON from './json/M03.json';
import M04_JSON from './json/M04.json';
import M05_JSON from './json/M05.json';
import M06_JSON from './json/M06.json';
import M07_JSON from './json/M07.json';
import M08_JSON from './json/M08.json';
import M09_JSON from './json/M09.json';
import M10_JSON from './json/M10.json';
import M11_JSON from './json/M11.json';
import M12_JSON from './json/M12.json';
import M13_JSON from './json/M13.json';
import M14A_JSON from './json/M14A.json';
import M14B_JSON from './json/M14B.json';
import M15_JSON from './json/M15.json';
import M16_JSON from './json/M16.json';
import M17_JSON from './json/M17.json';
import M18_JSON from './json/M18.json';
import M19_JSON from './json/M19.json';
import M20_JSON from './json/M20.json';
import M21_JSON from './json/M21.json';
import M22_JSON from './json/M22.json';
import M23_JSON from './json/M23.json';
import M24_JSON from './json/M24.json';
import MASTER_TRACKER_JSON from './json/master_progress_tracker_and_vault.json';
import PLACEMENT_TEST_JSON from './json/placement_test.json';

import type {
  AnyGate,
  CurriculumModule,
  Gate3Branching,
  GateId,
  MasterTrackerAndVault,
  ModuleId,
  PlacementTest,
  StageId,
  StageMetadata,
  StandardGate,
} from '../types/curriculum';

export const PLACEMENT_TEST = PLACEMENT_TEST_JSON as PlacementTest;

export const MASTER_TRACKER = MASTER_TRACKER_JSON as MasterTrackerAndVault;

export const ALL_MODULES: CurriculumModule[] = [
  M01_JSON,
  M02_JSON,
  M03_JSON,
  M04_JSON,
  M05_JSON,
  M06_JSON,
  M07_JSON,
  M08_JSON,
  M09_JSON,
  M10_JSON,
  M11_JSON,
  M12_JSON,
  M13_JSON,
  M14A_JSON,
  M14B_JSON,
  M15_JSON,
  M16_JSON,
  M17_JSON,
  M18_JSON,
  M19_JSON,
  M20_JSON,
  M21_JSON,
  M22_JSON,
  M23_JSON,
  M24_JSON,
] as CurriculumModule[];

export const ALL_GATES: AnyGate[] = [
  GATE_0_JSON,
  GATE_1_JSON,
  GATE_2_JSON,
  GATE_3_JSON,
  GATE_4_JSON,
  GATE_5_JSON,
] as AnyGate[];

export const MODULES_BY_ID: Record<ModuleId, CurriculumModule> = ALL_MODULES.reduce(
  (acc, mod) => {
    acc[mod.module_id] = mod;
    return acc;
  },
  {} as Record<ModuleId, CurriculumModule>,
);

export const GATES_BY_ID: Record<GateId, AnyGate> = ALL_GATES.reduce(
  (acc, gate) => {
    acc[gate.gate_id] = gate;
    return acc;
  },
  {} as Record<GateId, AnyGate>,
);

export const STAGES_METADATA: StageMetadata[] = [
  {
    stageId: 'STAGE_0',
    label: 'Giai đoạn 0 — Khởi đầu Từ Con số 0',
    subtitle: 'Tư thế, bản đồ 2 khóa nhạc & kết nối 2 tay',
    abrsmEquivalent: 'Pre-Grade 1',
    gateId: 'GATE_0',
    moduleIds: ['M01', 'M02', 'M03'],
    estimatedWeeksTotal: 8,
  },
  {
    stageId: 'STAGE_1',
    label: 'Giai đoạn 1 — Nền tảng Sơ cấp',
    subtitle: 'Luồn ngón cái, Baroque sơ cấp, Pedal vang & giọng thứ',
    abrsmEquivalent: 'Grade 1–2',
    gateId: 'GATE_1',
    moduleIds: ['M04', 'M05', 'M06', 'M07'],
    estimatedWeeksTotal: 28,
  },
  {
    stageId: 'STAGE_2',
    label: 'Giai đoạn 2 — Trung cấp Sơ khởi',
    subtitle: '12 giọng, Phức điệu 2 bè, Sonatina & Đệm hát thực chiến',
    abrsmEquivalent: 'Grade 3–5',
    gateId: 'GATE_2',
    moduleIds: ['M08', 'M09', 'M10', 'M11'],
    estimatedWeeksTotal: 60,
  },
  {
    stageId: 'STAGE_3',
    label: 'Giai đoạn 3 — Trung cấp Cao & Phân nhánh 70/30',
    subtitle: 'Lõi tốc độ/3 bè/4 kênh (70%) + Cổ điển hoặc Jazz (30%)',
    abrsmEquivalent: 'Grade 6–7',
    gateId: 'GATE_3',
    moduleIds: ['M12', 'M13', 'M14A', 'M14B', 'M15'],
    estimatedWeeksTotal: 60,
  },
  {
    stageId: 'STAGE_4',
    label: 'Giai đoạn 4 — Nâng cao & Nghệ thuật Biểu diễn',
    subtitle: 'Kỹ thuật siêu việt, Fugue/Sonata, Màu âm Ấn tượng & Tâm lý sân khấu',
    abrsmEquivalent: 'Grade 8 – Diploma',
    gateId: 'GATE_4',
    moduleIds: ['M16', 'M17', 'M18', 'M19'],
    estimatedWeeksTotal: 80,
  },
  {
    stageId: 'STAGE_5',
    label: 'Giai đoạn 5 — Hòa nhạc & Chuyên nghiệp',
    subtitle: 'Liszt/Rachmaninoff, Hòa tấu, Triết lý Neuhaus, Nghề nghiệp & Capstone',
    abrsmEquivalent: 'Concert / Pro Level',
    gateId: 'GATE_5',
    moduleIds: ['M20', 'M21', 'M22', 'M23', 'M24'],
    estimatedWeeksTotal: 108,
  },
];

export function getModuleById(moduleId: ModuleId | string): CurriculumModule | undefined {
  return MODULES_BY_ID[moduleId as ModuleId];
}

export function getGateById(gateId: GateId | string): AnyGate | undefined {
  return GATES_BY_ID[gateId as GateId];
}

export function getModulesByStage(stageId: StageId): CurriculumModule[] {
  return ALL_MODULES.filter((mod) => mod.stage_id === stageId);
}

export function getStageMetadata(stageId: StageId): StageMetadata | undefined {
  return STAGES_METADATA.find((stage) => stage.stageId === stageId);
}

export function isGate3Branching(gate: AnyGate): gate is Gate3Branching {
  return gate.gate_id === 'GATE_3';
}

export function isStandardGate(gate: AnyGate): gate is StandardGate {
  return gate.gate_id !== 'GATE_3';
}
