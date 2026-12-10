import 'server-only';
import { redirect } from 'next/navigation';
import { auditWrite } from '@/server/audit';
import { getFirebase } from '@/server/firebase';
import { requireUser } from '@/server/session';

export interface Profile {
  userId: string;
  /** ISO 3166-1 alpha-2. */
  country: string;
  /** ISO 4217. */
  baseCurrency: string;
  /** Hawl date as a Hijri (Umm al-Qura) month (1–12) and day (1–30). */
  hawlMonth: number;
  hawlDay: number;
  remindersEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ProfileValues = Pick<
  Profile,
  'country' | 'baseCurrency' | 'hawlMonth' | 'hawlDay' | 'remindersEnabled'
>;

export async function getProfile(userId: string): Promise<Profile | undefined> {
  const { firestore } = await getFirebase();
  const doc = await firestore.get<Omit<Profile, 'userId'>>(`users/${userId}`);
  return doc?.data.country ? { userId, ...doc.data } : undefined;
}

export async function saveProfile(userId: string, values: ProfileValues) {
  const { firestore } = await getFirebase();
  const existing = await getProfile(userId);
  const now = new Date();
  await firestore.commit([
    firestore.set(`users/${userId}`, {
      ...values,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }),
    auditWrite(firestore, userId, 'profile.saved'),
  ]);
}

/** The signed-in user and their profile; sends them to onboarding if it is missing. */
export async function requireProfile() {
  const user = await requireUser();
  const found = await getProfile(user.id);
  if (!found) redirect('/onboarding');
  return { user, profile: found };
}
