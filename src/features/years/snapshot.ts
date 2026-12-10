import type { Holding, Liability } from '@/features/records/records';

/** Decrypted snapshot payload: a record's values as confirmed at a review. */
export interface SnapshotRecord {
  category: string;
  currency: string;
  label: string;
  kind?: 'value' | 'weight';
  amount?: string;
  grams?: string;
  monthlyInstalment?: string;
}

export type SnapshotChange = 'unchanged' | 'updated' | 'added' | 'removed';

export interface SnapshotEntry extends SnapshotRecord {
  recordType: 'holding' | 'liability';
  recordId: string;
  change: SnapshotChange;
}

export function holdingSnapshot(h: Holding): SnapshotRecord {
  return {
    category: h.category,
    currency: h.currency,
    label: h.label,
    kind: h.kind,
    ...(h.amount ? { amount: h.amount } : {}),
    ...(h.grams ? { grams: h.grams } : {}),
  };
}

export function liabilitySnapshot(l: Liability): SnapshotRecord {
  return {
    category: l.category,
    currency: l.currency,
    label: l.label,
    amount: l.amount,
    ...(l.monthlyInstalment ? { monthlyInstalment: l.monthlyInstalment } : {}),
  };
}

/** The value as shown to the user: grams for metal by weight, otherwise the amount. */
export function snapshotValue(s: SnapshotRecord): string {
  return s.kind === 'weight' ? (s.grams ?? '0') : (s.amount ?? '0');
}

export interface ComparisonRow {
  recordType: 'holding' | 'liability';
  recordId: string;
  label: string;
  category: string;
  unit: string;
  previous?: string;
  current?: string;
}

/** Lines up this year's snapshot with last year's, item by item. */
export function compareYears(current: SnapshotEntry[], previous: SnapshotEntry[]): ComparisonRow[] {
  const rows = new Map<string, ComparisonRow>();
  const unit = (s: SnapshotRecord) => (s.kind === 'weight' ? 'g' : s.currency);
  for (const p of previous) {
    if (p.change === 'removed') continue;
    rows.set(p.recordId, {
      recordType: p.recordType,
      recordId: p.recordId,
      label: p.label,
      category: p.category,
      unit: unit(p),
      previous: snapshotValue(p),
    });
  }
  for (const c of current) {
    const row = rows.get(c.recordId) ?? {
      recordType: c.recordType,
      recordId: c.recordId,
      label: c.label,
      category: c.category,
      unit: unit(c),
    };
    rows.set(c.recordId, {
      ...row,
      label: c.label || row.label,
      unit: unit(c),
      ...(c.change === 'removed' ? {} : { current: snapshotValue(c) }),
    });
  }
  return [...rows.values()];
}
