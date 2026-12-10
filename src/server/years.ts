import 'server-only';
import type { Holding, Liability } from '@/features/records/records';
import type { ReviewDecision } from '@/features/years/review';
import {
  holdingSnapshot,
  liabilitySnapshot,
  type SnapshotEntry,
  type SnapshotRecord,
} from '@/features/years/snapshot';
import { toHijri } from '@/lib/hijri';
import { FirestoreError } from '@/firebase/firestore';
import { auditWrite } from '@/server/audit';
import { decryptJson, encryptJson } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';
import {
  archiveHolding,
  archiveLiability,
  assertRecordId,
  updateHolding,
  updateLiability,
} from '@/server/records';
import { getUserDataKey } from '@/server/user-key';

/** Every function here works under `users/{userId}`; callers pass the session's user. */
async function context(userId: string) {
  const { env, firestore } = await getFirebase();
  return { firestore, key: await getUserDataKey(firestore, env, userId) };
}

const yearsPath = (userId: string) => `users/${userId}/years`;
const yearPath = (userId: string, yearId: string) => `${yearsPath(userId)}/${yearId}`;

const snapshotContext = (id: string, userId: string) => `snapshot:${id}:${userId}`;
const calculationContext = (yearId: string, userId: string) => `year:${yearId}:${userId}`;
const paymentContext = (id: string, userId: string) => `payment:${id}:${userId}`;

/** One Zakat year. Its id is the Hijri year, so a user has at most one per Hijri year. */
export interface ZakatYearRow {
  id: string;
  userId: string;
  /** Gregorian date of the hawl, YYYY-MM-DD. */
  hawlDate: string;
  hijriYear: number;
  baseCurrency: string;
  status: 'open' | 'reviewed' | 'calculated';
  reviewedAt: Date | null;
  /** Encrypted engine result and prices; set when a calculation is saved. */
  calculation: string | null;
  calculatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type StoredYear = Omit<ZakatYearRow, 'id' | 'userId'>;
const toYear = (userId: string, doc: { id: string; data: StoredYear }): ZakatYearRow => ({
  id: doc.id,
  userId,
  ...doc.data,
});

/** What a saved calculation holds, encrypted, on its year. */
export interface SavedCalculation {
  /** The engine's full CalculationResult, as JSON. */
  result: unknown;
  summaries: unknown;
  /** Prices the user entered. */
  prices: Record<string, string>;
}

/** Newest first. */
export async function listYears(userId: string): Promise<ZakatYearRow[]> {
  const { firestore } = await getFirebase();
  const docs = await firestore.list<StoredYear>(yearsPath(userId));
  return docs.map((d) => toYear(userId, d)).sort((a, b) => b.hawlDate.localeCompare(a.hawlDate));
}

export async function getYear(userId: string, id: string): Promise<ZakatYearRow | undefined> {
  if (!/^\d{1,5}$/.test(id)) return undefined;
  const { firestore } = await getFirebase();
  const doc = await firestore.get<StoredYear>(yearPath(userId, id));
  return doc ? toYear(userId, doc) : undefined;
}

export async function getPreviousYear(userId: string, year: ZakatYearRow) {
  return (await listYears(userId)).find((y) => y.hawlDate < year.hawlDate);
}

/** Opens the year for a hawl date, or returns the one already open for that Hijri year. */
export async function openYear(userId: string, hawlDate: Date, baseCurrency: string) {
  const { firestore } = await getFirebase();
  const hijriYear = toHijri(hawlDate).year;
  const now = new Date();
  try {
    await firestore.commit([
      firestore.create(yearPath(userId, String(hijriYear)), {
        hawlDate: hawlDate.toISOString().slice(0, 10),
        hijriYear,
        baseCurrency,
        status: 'open',
        reviewedAt: null,
        calculation: null,
        calculatedAt: null,
        createdAt: now,
        updatedAt: now,
      }),
    ]);
  } catch (e) {
    if (!(e instanceof FirestoreError && e.status === 409)) throw e;
  }
  const year = await getYear(userId, String(hijriYear));
  if (!year) throw new Error('Could not open the Zakat year');
  return year;
}

export async function getSnapshot(userId: string, yearId: string): Promise<SnapshotEntry[]> {
  const { firestore, key } = await context(userId);
  const docs = await firestore.list<{
    recordType: SnapshotEntry['recordType'];
    recordId: string;
    change: SnapshotEntry['change'];
    payload: string;
  }>(`${yearPath(userId, yearId)}/snapshot`);
  return Promise.all(
    docs.map(async ({ id, data }) => ({
      recordType: data.recordType,
      recordId: data.recordId,
      change: data.change,
      ...(await decryptJson<SnapshotRecord>(key, data.payload, snapshotContext(id, userId))),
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

  const { firestore, key } = await context(userId);
  const snapshotPath = `${yearPath(userId, year.id)}/snapshot`;
  const previousItems = await firestore.list(snapshotPath);
  const sealed = await Promise.all(
    entries.map(async ({ recordType, recordId, change, ...record }) => {
      const id = crypto.randomUUID();
      const payload = await encryptJson(key, record, snapshotContext(id, userId));
      return firestore.create(`${snapshotPath}/${id}`, { recordType, recordId, change, payload });
    }),
  );
  // One atomic commit: a review replaces the year's snapshot completely or not at all.
  await firestore.commit([
    ...previousItems.map((item) => firestore.remove(item.path)),
    ...sealed,
    firestore.update(yearPath(userId, year.id), {
      status: 'reviewed',
      reviewedAt: new Date(),
      calculation: null,
      calculatedAt: null,
      updatedAt: new Date(),
    }),
    auditWrite(firestore, userId, 'year.reviewed'),
  ]);
}

function changeOf(action: ReviewDecision['action'], wasInPreviousYear: boolean) {
  if (action === 'removed') return 'removed' as const;
  if (!wasInPreviousYear) return 'added' as const;
  return action === 'changed' ? ('updated' as const) : ('unchanged' as const);
}

export async function saveCalculation(userId: string, yearId: string, saved: SavedCalculation) {
  const { firestore, key } = await context(userId);
  const calculation = await encryptJson(key, saved, calculationContext(yearId, userId));
  await firestore.commit([
    firestore.update(yearPath(userId, yearId), {
      status: 'calculated',
      calculation,
      calculatedAt: new Date(),
      updatedAt: new Date(),
    }),
    auditWrite(firestore, userId, 'year.calculated'),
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
  const { firestore, key } = await context(userId);
  const docs = await firestore.list<{ paidOn: string; currency: string; payload: string }>(
    `${yearPath(userId, yearId)}/payments`,
  );
  docs.sort((a, b) => a.data.paidOn.localeCompare(b.data.paidOn));
  return Promise.all(
    docs.map(async ({ id, data }) => ({
      id,
      paidOn: data.paidOn,
      currency: data.currency,
      ...(await decryptJson<{ amount: string; note: string }>(
        key,
        data.payload,
        paymentContext(id, userId),
      )),
    })),
  );
}

export async function addPayment(
  userId: string,
  yearId: string,
  input: { paidOn: string; currency: string; amount: string; note: string },
) {
  const { firestore, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(
    key,
    { amount: input.amount, note: input.note },
    paymentContext(id, userId),
  );
  await firestore.commit([
    firestore.create(`${yearPath(userId, yearId)}/payments/${id}`, {
      paidOn: input.paidOn,
      currency: input.currency,
      payload,
      createdAt: new Date(),
    }),
    auditWrite(firestore, userId, 'payment.added'),
  ]);
}

export async function deletePayment(userId: string, yearId: string, id: string) {
  assertRecordId(id);
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.remove(`${yearPath(userId, yearId)}/payments/${id}`),
    auditWrite(firestore, userId, 'payment.deleted'),
  ]);
}
