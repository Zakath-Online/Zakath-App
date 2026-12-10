import 'server-only';
import { eq } from 'drizzle-orm';
import { profile } from '@/db/schema';
import { getDb } from '@/server/db';

export async function getProfile(userId: string) {
  const db = await getDb();
  return db.query.profile.findFirst({ where: eq(profile.userId, userId) });
}
