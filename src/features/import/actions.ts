'use server';

import { listCurrencies } from '@/features/profile/profile';
import { createHolding, createLiability } from '@/server/records';
import { requireUser } from '@/server/session';
import { parseHandoff } from './handoff';

const MAX_BYTES = 64 * 1024;

/** Saves confirmed hand-off figures as the user's own records. */
export async function importRecords(json: string): Promise<{ ok: boolean; count?: number }> {
  const user = await requireUser();
  if (json.length > MAX_BYTES) return { ok: false };
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  const records = parseHandoff(
    value,
    listCurrencies().map((c) => c.code),
  );
  if (!records) return { ok: false };
  for (const h of records.holdings) {
    await createHolding(user.id, { ...h, kind: 'value', currency: records.currency });
  }
  for (const l of records.liabilities) {
    await createLiability(user.id, { ...l, currency: records.currency });
  }
  return { ok: true, count: records.holdings.length + records.liabilities.length };
}
