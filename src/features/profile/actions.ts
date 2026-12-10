'use server';

import { redirect } from 'next/navigation';
import { saveProfile } from '@/server/profile';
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

  await saveProfile(user.id, result.value);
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
