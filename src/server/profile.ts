import 'server-only';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { profile } from '@/db/schema';
import { getDb } from '@/server/db';
import { requireUser } from '@/server/session';

export async function getProfile(userId: string) {
  const db = await getDb();
  return db.query.profile.findFirst({ where: eq(profile.userId, userId) });
}

/** The signed-in user and their profile; sends them to onboarding if it is missing. */
export async function requireProfile() {
  const user = await requireUser();
  const found = await getProfile(user.id);
  if (!found) redirect('/onboarding');
  return { user, profile: found };
}
