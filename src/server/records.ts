import 'server-only';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { auditEvent, holding, liability } from '@/db/schema';
import type {
  Holding,
  HoldingPayload,
  Liability,
  LiabilityPayload,
} from '@/features/records/records';
import type { AssetCategory, LiabilityCategory } from '@zakath-online/engine';
import { decryptJson, encryptJson } from '@/server/crypto';
import { getDb, getEnv, type Db } from '@/server/db';
import { getUserDataKey } from '@/server/user-key';

/** Every read and write here is scoped to `userId`; callers pass the session's user. */
async function context(userId: string) {
  const [db, env] = [await getDb(), await getEnv()];
  return { db, key: await getUserDataKey(db, env, userId) };
}

const holdingContext = (id: string, userId: string) => `holding:${id}:${userId}`;
const liabilityContext = (id: string, userId: string) => `liability:${id}:${userId}`;

function audit(db: Db, userId: string, type: string) {
  return db.insert(auditEvent).values({ id: crypto.randomUUID(), userId, type });
}

export interface HoldingInput extends HoldingPayload {
  category: AssetCategory;
  kind: 'value' | 'weight';
  currency: string;
}

export interface LiabilityInput extends LiabilityPayload {
  category: LiabilityCategory;
  currency: string;
}

function holdingPayload(input: HoldingInput): HoldingPayload {
  return {
    label: input.label,
    ...(input.amount ? { amount: input.amount } : {}),
    ...(input.grams ? { grams: input.grams } : {}),
  };
}

function liabilityPayload(input: LiabilityInput): LiabilityPayload {
  return {
    label: input.label,
    amount: input.amount,
    ...(input.monthlyInstalment ? { monthlyInstalment: input.monthlyInstalment } : {}),
  };
}

export async function listHoldings(
  userId: string,
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<Holding[]> {
  const { db, key } = await context(userId);
  const rows = await db
    .select()
    .from(holding)
    .where(
      includeArchived
        ? eq(holding.userId, userId)
        : and(eq(holding.userId, userId), isNull(holding.archivedAt)),
    )
    .orderBy(asc(holding.createdAt));
  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      category: row.category as AssetCategory,
      kind: row.kind,
      currency: row.currency,
      updatedAt: row.updatedAt,
      ...(row.archivedAt ? { archivedAt: row.archivedAt } : {}),
      ...(await decryptJson<HoldingPayload>(key, row.payload, holdingContext(row.id, userId))),
    })),
  );
}

export async function getHolding(userId: string, id: string): Promise<Holding | undefined> {
  return (await listHoldings(userId)).find((h) => h.id === id);
}

export async function createHolding(userId: string, input: HoldingInput): Promise<string> {
  const { db, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(key, holdingPayload(input), holdingContext(id, userId));
  await db.batch([
    db.insert(holding).values({
      id,
      userId,
      category: input.category,
      kind: input.kind,
      currency: input.currency,
      payload,
    }),
    audit(db, userId, 'holding.created'),
  ]);
  return id;
}

export async function updateHolding(userId: string, id: string, input: HoldingInput) {
  const { db, key } = await context(userId);
  const payload = await encryptJson(key, holdingPayload(input), holdingContext(id, userId));
  await db.batch([
    db
      .update(holding)
      .set({ category: input.category, kind: input.kind, currency: input.currency, payload })
      .where(and(eq(holding.id, id), eq(holding.userId, userId))),
    audit(db, userId, 'holding.updated'),
  ]);
}

export async function archiveHolding(userId: string, id: string) {
  const db = await getDb();
  await db.batch([
    db
      .update(holding)
      .set({ archivedAt: new Date() })
      .where(and(eq(holding.id, id), eq(holding.userId, userId))),
    audit(db, userId, 'holding.archived'),
  ]);
}

export async function listLiabilities(
  userId: string,
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<Liability[]> {
  const { db, key } = await context(userId);
  const rows = await db
    .select()
    .from(liability)
    .where(
      includeArchived
        ? eq(liability.userId, userId)
        : and(eq(liability.userId, userId), isNull(liability.archivedAt)),
    )
    .orderBy(asc(liability.createdAt));
  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      category: row.category as LiabilityCategory,
      currency: row.currency,
      updatedAt: row.updatedAt,
      ...(row.archivedAt ? { archivedAt: row.archivedAt } : {}),
      ...(await decryptJson<LiabilityPayload>(key, row.payload, liabilityContext(row.id, userId))),
    })),
  );
}

export async function getLiability(userId: string, id: string): Promise<Liability | undefined> {
  return (await listLiabilities(userId)).find((l) => l.id === id);
}

export async function createLiability(userId: string, input: LiabilityInput): Promise<string> {
  const { db, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(key, liabilityPayload(input), liabilityContext(id, userId));
  await db.batch([
    db.insert(liability).values({
      id,
      userId,
      category: input.category,
      currency: input.currency,
      payload,
    }),
    audit(db, userId, 'liability.created'),
  ]);
  return id;
}

export async function updateLiability(userId: string, id: string, input: LiabilityInput) {
  const { db, key } = await context(userId);
  const payload = await encryptJson(key, liabilityPayload(input), liabilityContext(id, userId));
  await db.batch([
    db
      .update(liability)
      .set({ category: input.category, currency: input.currency, payload })
      .where(and(eq(liability.id, id), eq(liability.userId, userId))),
    audit(db, userId, 'liability.updated'),
  ]);
}

export async function archiveLiability(userId: string, id: string) {
  const db = await getDb();
  await db.batch([
    db
      .update(liability)
      .set({ archivedAt: new Date() })
      .where(and(eq(liability.id, id), eq(liability.userId, userId))),
    audit(db, userId, 'liability.archived'),
  ]);
}
