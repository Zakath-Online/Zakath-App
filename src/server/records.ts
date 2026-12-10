import 'server-only';
import type {
  Holding,
  HoldingPayload,
  Liability,
  LiabilityPayload,
} from '@/features/records/records';
import type { AssetCategory, LiabilityCategory } from '@zakath-online/engine';
import { auditWrite } from '@/server/audit';
import { decryptJson, encryptJson } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';
import { getUserDataKey } from '@/server/user-key';

/** Every read and write here is under `users/{userId}`; callers pass the session's user. */
async function context(userId: string) {
  const { env, firestore } = await getFirebase();
  return { firestore, key: await getUserDataKey(firestore, env, userId) };
}

interface StoredRecord {
  category: string;
  kind?: 'value' | 'weight';
  currency: string;
  payload: string;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
}

/** Record ids come from URLs and forms; only our own UUIDs may become part of a path. */
export function assertRecordId(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) {
    throw new Error('Invalid record id');
  }
  return id;
}

const holdingsPath = (userId: string) => `users/${userId}/holdings`;
const liabilitiesPath = (userId: string) => `users/${userId}/liabilities`;

/** Live records first-created first; archived ones only when asked for. */
async function listStored(collection: string, includeArchived: boolean) {
  const { firestore } = await getFirebase();
  const docs = await firestore.list<StoredRecord>(collection);
  return docs
    .filter((d) => includeArchived || !d.data.archivedAt)
    .sort((a, b) => a.data.createdAt.getTime() - b.data.createdAt.getTime());
}

const holdingContext = (id: string, userId: string) => `holding:${id}:${userId}`;
const liabilityContext = (id: string, userId: string) => `liability:${id}:${userId}`;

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
  const { key } = await context(userId);
  const docs = await listStored(holdingsPath(userId), includeArchived);
  return Promise.all(
    docs.map(async ({ id, data }) => ({
      id,
      category: data.category as AssetCategory,
      kind: data.kind ?? 'value',
      currency: data.currency,
      updatedAt: data.updatedAt,
      ...(data.archivedAt ? { archivedAt: data.archivedAt } : {}),
      ...(await decryptJson<HoldingPayload>(key, data.payload, holdingContext(id, userId))),
    })),
  );
}

export async function getHolding(userId: string, id: string): Promise<Holding | undefined> {
  return (await listHoldings(userId)).find((h) => h.id === id);
}

export async function createHolding(userId: string, input: HoldingInput): Promise<string> {
  const { firestore, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(key, holdingPayload(input), holdingContext(id, userId));
  const now = new Date();
  await firestore.commit([
    firestore.create(`${holdingsPath(userId)}/${id}`, {
      category: input.category,
      kind: input.kind,
      currency: input.currency,
      payload,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    }),
    auditWrite(firestore, userId, 'holding.created'),
  ]);
  return id;
}

export async function updateHolding(userId: string, id: string, input: HoldingInput) {
  assertRecordId(id);
  const { firestore, key } = await context(userId);
  const payload = await encryptJson(key, holdingPayload(input), holdingContext(id, userId));
  await firestore.commit([
    firestore.update(`${holdingsPath(userId)}/${id}`, {
      category: input.category,
      kind: input.kind,
      currency: input.currency,
      payload,
      updatedAt: new Date(),
    }),
    auditWrite(firestore, userId, 'holding.updated'),
  ]);
}

export async function archiveHolding(userId: string, id: string) {
  assertRecordId(id);
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.update(`${holdingsPath(userId)}/${id}`, { archivedAt: new Date() }),
    auditWrite(firestore, userId, 'holding.archived'),
  ]);
}

export async function listLiabilities(
  userId: string,
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<Liability[]> {
  const { key } = await context(userId);
  const docs = await listStored(liabilitiesPath(userId), includeArchived);
  return Promise.all(
    docs.map(async ({ id, data }) => ({
      id,
      category: data.category as LiabilityCategory,
      currency: data.currency,
      updatedAt: data.updatedAt,
      ...(data.archivedAt ? { archivedAt: data.archivedAt } : {}),
      ...(await decryptJson<LiabilityPayload>(key, data.payload, liabilityContext(id, userId))),
    })),
  );
}

export async function getLiability(userId: string, id: string): Promise<Liability | undefined> {
  return (await listLiabilities(userId)).find((l) => l.id === id);
}

export async function createLiability(userId: string, input: LiabilityInput): Promise<string> {
  const { firestore, key } = await context(userId);
  const id = crypto.randomUUID();
  const payload = await encryptJson(key, liabilityPayload(input), liabilityContext(id, userId));
  const now = new Date();
  await firestore.commit([
    firestore.create(`${liabilitiesPath(userId)}/${id}`, {
      category: input.category,
      currency: input.currency,
      payload,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    }),
    auditWrite(firestore, userId, 'liability.created'),
  ]);
  return id;
}

export async function updateLiability(userId: string, id: string, input: LiabilityInput) {
  assertRecordId(id);
  const { firestore, key } = await context(userId);
  const payload = await encryptJson(key, liabilityPayload(input), liabilityContext(id, userId));
  await firestore.commit([
    firestore.update(`${liabilitiesPath(userId)}/${id}`, {
      category: input.category,
      currency: input.currency,
      payload,
      updatedAt: new Date(),
    }),
    auditWrite(firestore, userId, 'liability.updated'),
  ]);
}

export async function archiveLiability(userId: string, id: string) {
  assertRecordId(id);
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.update(`${liabilitiesPath(userId)}/${id}`, { archivedAt: new Date() }),
    auditWrite(firestore, userId, 'liability.archived'),
  ]);
}
