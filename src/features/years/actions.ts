'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireProfile } from '@/server/profile';
import { listHoldings, listLiabilities } from '@/server/records';
import {
  addPayment,
  completeReview,
  deletePayment,
  getYear,
  openYear,
  saveCalculation,
  type SavedCalculation,
} from '@/server/years';
import { isStorableCalculation, parsePayment } from './payments';
import { parseReview, reviewableHawlDate, toIsoDate } from './review';

export interface FormState {
  errors?: Record<string, string>;
}

const MAX_CALCULATION_BYTES = 256 * 1024;

export async function startReview(): Promise<void> {
  const { user, profile } = await requireProfile();
  const hawlDate = reviewableHawlDate(
    { month: profile.hawlMonth, day: profile.hawlDay },
    new Date(),
  );
  const year = await openYear(user.id, hawlDate, profile.baseCurrency);
  redirect(year.status === 'open' ? `/years/${year.id}/review` : `/years/${year.id}`);
}

export async function submitReview(_state: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireProfile();
  const year = await getYear(user.id, String(form.get('yearId') ?? ''));
  if (!year) return { errors: { form: 'This Zakat year no longer exists.' } };
  const [holdings, liabilities] = await Promise.all([
    listHoldings(user.id),
    listLiabilities(user.id),
  ]);
  const parsed = parseReview(form, holdings, liabilities);
  if (!parsed.ok) return { errors: parsed.errors };
  await completeReview(user.id, year, parsed.decisions, holdings, liabilities);
  redirect(`/years/${year.id}`);
}

export async function saveYearCalculation(yearId: string, json: string): Promise<{ ok: boolean }> {
  const { user } = await requireProfile();
  const year = await getYear(user.id, yearId);
  if (!year || year.status === 'open' || json.length > MAX_CALCULATION_BYTES) return { ok: false };
  let saved: unknown;
  try {
    saved = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  if (!isStorableCalculation(saved)) return { ok: false };
  await saveCalculation(user.id, yearId, saved as SavedCalculation);
  revalidatePath(`/years/${yearId}`);
  return { ok: true };
}

export async function recordPayment(_state: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireProfile();
  const year = await getYear(user.id, String(form.get('yearId') ?? ''));
  if (!year) return { errors: { form: 'This Zakat year no longer exists.' } };
  const parsed = parsePayment(form, toIsoDate(new Date()));
  if (!parsed.ok) return { errors: parsed.errors };
  await addPayment(user.id, year.id, { ...parsed.value, currency: year.baseCurrency });
  revalidatePath(`/years/${year.id}`);
  return {};
}

export async function removePayment(form: FormData): Promise<void> {
  const { user } = await requireProfile();
  const year = await getYear(user.id, String(form.get('yearId') ?? ''));
  if (!year) return;
  await deletePayment(user.id, year.id, String(form.get('id') ?? ''));
  revalidatePath(`/years/${year.id}`);
}
