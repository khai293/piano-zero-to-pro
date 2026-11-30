import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProvider, useAppStore } from '../state/useAppStore';
import type { VaultPieceEntry } from '../types/curriculum';
import {
  VAULT_INTERVAL_SEQUENCE,
  addDaysIsoDate,
  applyVaultEvaluation,
  getNextVaultInterval,
} from '../utils/vault';

function createSampleVaultEntry(overrides: Partial<VaultPieceEntry> = {}): VaultPieceEntry {
  return {
    id: 'test-piece-1',
    vaultId: 'V_01',
    moduleId: 'M03',
    stageId: 'STAGE_0',
    gateId: 'GATE_0',
    pieceTitle: 'C Major 5-Finger Song',
    targetBpm: '76 BPM',
    enteredDate: '2026-01-01',
    currentIntervalDay: 1,
    nextReviewDate: '2026-01-01',
    lastRunErrors: 0,
    lastStumblingSpots: 0,
    resetCount: 0,
    status: 'ACTIVE_CYCLE',
    ...overrides,
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return createElement(AppProvider, null, children);
}

describe('Spaced Repetition Vault Logic', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('computes exact interval progression Day 1 -> 3 -> 7 -> 14 -> 30', () => {
    expect(VAULT_INTERVAL_SEQUENCE).toEqual([1, 3, 7, 14, 30]);
    expect(getNextVaultInterval(1)).toBe(3);
    expect(getNextVaultInterval(3)).toBe(7);
    expect(getNextVaultInterval(7)).toBe(14);
    expect(getNextVaultInterval(14)).toBe(30);
    expect(getNextVaultInterval(30)).toBe(30);
  });

  it('promotes a piece through Day 1 -> 3 -> 7 -> 14 -> 30 -> MASTERED_30_DAY when errors <= 1', () => {
    const startDate = '2026-03-01';
    const day1 = createSampleVaultEntry({ enteredDate: startDate, nextReviewDate: startDate });

    const day3 = applyVaultEvaluation(day1, { minorErrors: 1, stumblingSpots: 0 }, '2026-03-01');
    expect(day3.currentIntervalDay).toBe(3);
    expect(day3.nextReviewDate).toBe(addDaysIsoDate('2026-03-01', 3));
    expect(day3.status).toBe('ACTIVE_CYCLE');

    const day7 = applyVaultEvaluation(day3, { minorErrors: 0, stumblingSpots: 0 }, '2026-03-04');
    expect(day7.currentIntervalDay).toBe(7);
    expect(day7.nextReviewDate).toBe(addDaysIsoDate('2026-03-04', 7));
    expect(day7.status).toBe('ACTIVE_CYCLE');

    const day14 = applyVaultEvaluation(day7, { minorErrors: 1, stumblingSpots: 1 }, '2026-03-11');
    expect(day14.currentIntervalDay).toBe(14);
    expect(day14.nextReviewDate).toBe(addDaysIsoDate('2026-03-11', 14));
    expect(day14.status).toBe('ACTIVE_CYCLE');

    const day30 = applyVaultEvaluation(day14, { minorErrors: 0, stumblingSpots: 0 }, '2026-03-25');
    expect(day30.currentIntervalDay).toBe(30);
    expect(day30.nextReviewDate).toBe(addDaysIsoDate('2026-03-25', 30));
    expect(day30.status).toBe('MASTERED_30_DAY');
  });

  it('resets back to Day 1 and increments resetCount when stumblingSpots >= 2', () => {
    const entryAtDay14 = createSampleVaultEntry({
      currentIntervalDay: 14,
      nextReviewDate: '2026-03-20',
      resetCount: 1,
    });

    const resetResult = applyVaultEvaluation(
      entryAtDay14,
      { minorErrors: 0, stumblingSpots: 2 },
      '2026-03-20',
    );

    expect(resetResult.currentIntervalDay).toBe(1);
    expect(resetResult.nextReviewDate).toBe('2026-03-21');
    expect(resetResult.resetCount).toBe(2);
    expect(resetResult.status).toBe('RESET_CHUNK_REPAIR');
  });

  it('holds interval steady and schedules next-day retry when minorErrors >= 2 without >= 2 stumbles', () => {
    const entryAtDay7 = createSampleVaultEntry({ currentIntervalDay: 7 });

    const heldResult = applyVaultEvaluation(
      entryAtDay7,
      { minorErrors: 3, stumblingSpots: 1 },
      '2026-04-01',
    );

    expect(heldResult.currentIntervalDay).toBe(7);
    expect(heldResult.nextReviewDate).toBe('2026-04-02');
    expect(heldResult.resetCount).toBe(0);
    expect(heldResult.status).toBe('ACTIVE_CYCLE');
  });

  it('integrates promoteVaultItem, resetVaultItem, and custom pieces in useAppStore', () => {
    const { result } = renderHook(() => useAppStore(), { wrapper });

    expect(result.current.vaultItems.length).toBeGreaterThanOrEqual(1);

    act(() => {
      result.current.addCustomVaultPiece({
        pieceTitle: 'Bach Prelude in C Major',
        moduleId: 'M09',
        targetBpm: '80 BPM',
      });
    });

    const added = result.current.vaultItems.find(
      (item) => item.pieceTitle === 'Bach Prelude in C Major',
    );
    expect(added).toBeDefined();
    expect(added?.stageId).toBe('STAGE_2');
    expect(added?.currentIntervalDay).toBe(1);

    const targetId = added!.id;

    // Promote Day 1 -> 3 -> 7 -> 14 -> 30
    for (const expectedDay of [3, 7, 14, 30] as const) {
      act(() => {
        result.current.promoteVaultItem(targetId);
      });
      const updated = result.current.vaultItems.find((item) => item.id === targetId);
      expect(updated?.currentIntervalDay).toBe(expectedDay);
    }

    const mastered = result.current.vaultItems.find((item) => item.id === targetId);
    expect(mastered?.status).toBe('MASTERED_30_DAY');

    // Reset back to Day 1
    act(() => {
      result.current.resetVaultItem(targetId);
    });
    const afterReset = result.current.vaultItems.find((item) => item.id === targetId);
    expect(afterReset?.currentIntervalDay).toBe(1);
    expect(afterReset?.status).toBe('RESET_CHUNK_REPAIR');
    expect(afterReset?.resetCount).toBe(1);
  });
});
