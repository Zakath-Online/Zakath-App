'use server';

import { redirect } from 'next/navigation';
import { auditEvent, profile } from '@/db/schema';
import { getDb } from '@/server/db';
import { requireUser } from '@/server/session';
import { parseProfile, type ProfileField } from './profile';

export interface ProfileFormState {
  errors?: Partial<Record<ProfileField, string>>;
  saved?: boolean;
}

async function save(form: FormData) {
  const user = await requireUser();
  const result = parseProfile(form);
  if (!result.ok) return { errors: result.errors };

  const db = await getDb();
  await db.batch([
    db
      .insert(profile)
      .values({ userId: user.id, ...result.value })
      .onConflictDoUpdate({ target: profile.userId, set: result.value }),
    db
      .insert(auditEvent)
      .values({ id: crypto.randomUUID(), userId: user.id, type: 'profile.saved' }),
  ]);
  return null;
}

export async function completeOnboarding(
  _state: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  const failed = await save(form);
  if (failed) return failed;
  redirect('/dashboard');
}

export async function updateProfile(
  _state: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  return (await save(form)) ?? { saved: true };
}
