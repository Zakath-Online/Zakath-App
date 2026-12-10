import 'server-only';
import { and, desc, eq, lt } from 'drizzle-orm';
import { auditEvent, payment, snapshotItem, zakatYear } from '@/db/schema';
import type { Holding, Liability } from '@/features/records/records';
import type { ReviewDecision } from '@/features/years/review';
import {
  holdingSnapshot,
  liabilitySnapshot,
  type SnapshotEntry,
  type SnapshotRecord,
} from '@/features/years/snapshot';
import { toHijri } from '@/lib/hijri';
import { decryptJson, encryptJson } from '@/server/crypto';
import { getDb, getEnv, type Db } from '@/server/db';
import { archiveHolding, archiveLiability, updateHolding, updateLiability } from '@/server/records';
import { getUserDataKey } from '@/server/user-key';

/** Every function here is scoped to `userId`; callers pass the session's user. */
async function context(userId: string) {
  const [db, env] = [await getDb(), await getEnv()];
  return { db, key: await getUserDataKey(db, env, userId) };
}

const snapshotContext = (id: string, userId: string) => `snapshot:${id}:${userId}`;
const calculationContext = (yearId: string, userId: string) => `year:${yearId}:${userId}`;
const paymentContext = (id: string, userId: string) => `payment:${id}:${userId}`;

function audit(db: Db, userId: string, type: string) {
  return db.insert(auditEvent).values({ id: crypto.randomUUID(), userId, type });
}

export type ZakatYearRow = typeof zakatYear.$inferSelect;

/** What a saved calculation holds, encrypted, on its year. */
export interface SavedCalculation {
  /** The engine's full CalculationResult, as JSON. */
  result: unknown;
  summaries: unknown;
  /** Prices the user entered. */
  prices: Record<string, string>;
}

export async function listYears(userId: string): Promise<ZakatYearRow[]> {
  const db = await getDb();
  return db
    .select()
    .from(zakatYear)
    .where(eq(zakatYear.userId, userId))
    .orderBy(desc(zakatYear.hawlDate));
}

export async function getYear(userId: string, id: string): Promise<ZakatYearRow | undefined> {
  const db = await getDb();
  return db.query.zakatYear.findFirst({
    where: and(eq(zakatYear.id, id), eq(zakatYear.userId, userId)),
  });
}

export async function getPreviousYear(userId: string, year: ZakatYearRow) {
  const db = await getDb();
  return db.query.zakatYear.findFirst({
    where: and(eq(zakatYear.userId, userId), lt(zakatYear.hawlDate, year.hawlDate)),
    orderBy: desc(zakatYear.hawlDate),
  });
}

/** Opens the year for a hawl date, or returns the one already open for that Hijri year. */
export async function openYear(userId: string, hawlDate: Date, baseCurrency: string) {
  const db = await getDb();
  const hijriYear = toHijri(hawlDate).year;
  await db
    .insert(zakatYear)
    .values({
      id: crypto.randomUUID(),
      userId,
      hawlDate: hawlDate.toISOString().slice(0, 10),
      hijriYear,
      baseCurrency,
    })
    .onConflictDoNothing();
  const year = await db.query.zakatYear.findFirst({
    where: and(eq(zakatYear.userId, userId), eq(zakatYear.hijriYear, hijriYear)),
  });
  if (!year) throw new Error('Could not open the Zakat year');
  return year;
}

export async function getSnapshot(userId: string, yearId: string): Promise<SnapshotEntry[]> {
  const { db, key } = await context(userId);
  const rows = await db
    .select()
    .from(snapshotItem)
    .where(and(eq(snapshotItem.zakatYearId, yearId), eq(snapshotItem.userId, userId)));
  return Promise.all(
    rows.map(async (row) => ({
      recordType: row.recordType,
      recordId: row.recordId,
      change: row.change,
      ...(await decryptJson<SnapshotRecord>(key, row.payload, snapshotContext(row.id, userId))),
    })),
  );
}

/**
 * Applies the review's answers to the live records, then freezes every record's confirmed
 * values as this year's snapshot. Items not in last year's snapshot are marked as added.
 */
export async function completeReview(
  userId: string,
  year: ZakatYearRow,
  decisions: ReviewDecision[],
  holdings: Holding[],
  liabilities: Liability[],
) {
  const previous = await getPreviousYear(userId, year);
  const previousIds = new Set(
    previous ? (await getSnapshot(userId, previous.id)).map((s) => s.recordId) : [],
  );
  const entries: SnapshotEntry[] = [];

  for (const d of decisions) {
    if (d.recordType === 'holding') {
      const h = holdings.find((x) => x.id === d.recordId);
      if (!h) continue;
      const confirmed: Holding =
        d.action === 'changed'
          ? { ...h, ...(h.kind === 'weight' ? { grams: d.value } : { amount: d.value }) }
          : h;
      if (d.action === 'changed') await updateHolding(userId, h.id, confirmed);
      if (d.action === 'removed') await archiveHolding(userId, h.id);
      entries.push({
        recordType: 'holding',
        recordId: h.id,
        change: changeOf(d.action, previousIds.has(h.id)),
        ...holdingSnapshot(confirmed),
      });
    } else {
      const l = liabilities.find((x) => x.id === d.recordId);
      if (!l) continue;
      const confirmed: Liability =
        d.action === 'changed' ? { ...l, amount: d.value ?? l.amount } : l;
      if (d.action === 'changed') await updateLiability(userId, l.id, confirmed);
      if (d.action === 'removed') await archiveLiability(userId, l.id);
      entries.push({
        recordType: 'liability',
        recordId: l.id,
        change: changeOf(d.action, previousIds.has(l.id)),
        ...liabilitySnapshot(confirmed),
      });
    }
  }

  const { db, key } = await context(userId);
  // Encrypt first, then build statements: query builders are thenables, so returning one
  // from an async function would run it outside the batch.
  const sealed = await Promise.all(
    entries.map(async ({ recordType, recordId, change, ...record }) => {
      const id = crypto.randomUUID();
      const payload = await encryptJson(key, record, snapshotContext(id, userId));
      return { id, zakatYearId: year.id, userId, recordType, recordId, change, payload };
    }),
  );
  const inserts = sealed.map((values) => db.insert(snapshotItem).values(values));
  await db.batch([
    db
      .delete(snapshotItem)
      .where(and(eq(snapshotItem.zakatYearId, year.id), eq(snapshotItem.userId, userId))),
    ...inserts,
    db
      .update(zakatYear)
      .set({ status: 'reviewed', reviewedAt: new Date(), calculation: null, calculatedAt: null })
      .where(and(eq(zakatYear.id, year.id), eq(zakatYear.userId, userId))),
    audit(db, userId, 'year.reviewed'),
  ]);
}

function changeOf(action: ReviewDecision['action'], wasInPreviousYear: boolean) {
  if (action === 'removed') return 'removed' as const;
  if (!wasInPreviousYear) return 'added' as const;
  return action === 'changed' ? ('updated' as const) : ('unchanged' as const);
}

export async function saveCalculation(userId: string, yearId: string, saved: SavedCalculation) {
  const { db, key } = await context(userId);
  const calculation = await encryptJson(key, saved, calculationContext(yearId, userId));
  await db.batch([
    db
      .update(zakatYear)
      .set({ status: 'calculated', calculation, calculatedAt: new Date() })
      .where(and(eq(zakatYear.id, yearId), eq(zakatYear.userId, userId))),
    audit(db, userId, 'year.calculated'),
  ]);
}

export async function readCalculation(
  userId: string,
  year: ZakatYearRow,
): Promise<SavedCalculation | undefined> {
  if (!year.calculation) return undefined;
  const { key } = await context(userId);
  return decryptJson<SavedCalculation>(key, year.calculation, calculationContext(year.id, userId));
}

export interface Payment {
  id: string;
  paidOn: string;
  currency: string;
  amount: string;
  note: string;
}

export async function listPayments(userId: string, yearId: string): Promise<Payment[]> {
  const { db, key } = await context(userId);
  const rows = await db
    .select()
    .from(payment)
    .where(and(eq(payment.zakatYearId, yearId), eq(payment.userId, userId)))
    .orderBy(payment.paidOn);
  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      paidOn: row.paidOn,
      currency: row.currency,
      ...(await decryptJson<{ amount: string; note: string }>(
        key,
        row.payload,
        paymentContext(row.id, userId),
      )),
    })),
  );
}

export async function addPayment(
  userId: string,
  yearId: string,
  input: { paidOn: string; currency: string; amount: string; note: string },
) {
  const { db, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(
    key,
    { amount: input.amount, note: input.note },
    paymentContext(id, userId),
  );
  await db.batch([
    db.insert(payment).values({
      id,
      zakatYearId: yearId,
      userId,
      paidOn: input.paidOn,
      currency: input.currency,
      payload,
    }),
    audit(db, userId, 'payment.added'),
  ]);
}

export async function deletePayment(userId: string, id: string) {
  const db = await getDb();
  await db.batch([
    db.delete(payment).where(and(eq(payment.id, id), eq(payment.userId, userId))),
    audit(db, userId, 'payment.deleted'),
  ]);
}
