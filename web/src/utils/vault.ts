import type { VaultIntervalDay, VaultPieceEntry } from '../types/curriculum';

export const VAULT_INTERVAL_SEQUENCE: VaultIntervalDay[] = [1, 3, 7, 14, 30];

export interface VaultReviewMetrics {
  minorErrors: number;
  stumblingSpots: number;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIsoDate(baseIsoDate: string, days: number): string {
  const date = new Date(`${baseIsoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getNextVaultInterval(current: VaultIntervalDay): VaultIntervalDay {
  const index = VAULT_INTERVAL_SEQUENCE.indexOf(current);
  if (index === -1 || index >= VAULT_INTERVAL_SEQUENCE.length - 1) {
    return 30;
  }
  return VAULT_INTERVAL_SEQUENCE[index + 1];
}

export function applyVaultEvaluation(
  entry: VaultPieceEntry,
  metrics: VaultReviewMetrics,
  today: string = getTodayIsoDate(),
): VaultPieceEntry {
  const { minorErrors, stumblingSpots } = metrics;
  if (stumblingSpots >= 2) {
    return {
      ...entry,
      currentIntervalDay: 1,
      nextReviewDate: addDaysIsoDate(today, 1),
      lastRunErrors: minorErrors,
      lastStumblingSpots: stumblingSpots,
      resetCount: entry.resetCount + 1,
      status: 'RESET_CHUNK_REPAIR',
    };
  }

  if (minorErrors <= 1) {
    const nextInterval = getNextVaultInterval(entry.currentIntervalDay);
    return {
      ...entry,
      currentIntervalDay: nextInterval,
      nextReviewDate: addDaysIsoDate(today, nextInterval),
      lastRunErrors: minorErrors,
      lastStumblingSpots: stumblingSpots,
      status: nextInterval === 30 ? 'MASTERED_30_DAY' : 'ACTIVE_CYCLE',
    };
  }

  return {
    ...entry,
    nextReviewDate: addDaysIsoDate(today, 1),
    lastRunErrors: minorErrors,
    lastStumblingSpots: stumblingSpots,
    status: 'ACTIVE_CYCLE',
  };
}
