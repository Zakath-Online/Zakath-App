'use server';

import { redirect } from 'next/navigation';
import { listCurrencies } from '@/features/profile/profile';
import {
  archiveHolding,
  archiveLiability,
  createHolding,
  createLiability,
  getHolding,
  getLiability,
  updateHolding,
  updateLiability,
} from '@/server/records';
import { requireUser } from '@/server/session';
import { parseHoldingForm, parseLiabilityForm, type FieldErrors } from './records';

export interface RecordFormState {
  errors?: FieldErrors;
}

const currencyCodes = () => listCurrencies().map((c) => c.code);

export async function saveHolding(
  _state: RecordFormState,
  form: FormData,
): Promise<RecordFormState> {
  const user = await requireUser();
  const parsed = parseHoldingForm(form, currencyCodes());
  if (!parsed.ok) return { errors: parsed.errors };
  const id = String(form.get('id') ?? '');
  if (id) {
    if (!(await getHolding(user.id, id)))
      return { errors: { form: 'This item no longer exists.' } };
    await updateHolding(user.id, id, parsed.value);
  } else {
    await createHolding(user.id, parsed.value);
  }
  redirect('/assets');
}

export async function removeHolding(form: FormData): Promise<void> {
  const user = await requireUser();
  await archiveHolding(user.id, String(form.get('id') ?? ''));
  redirect('/assets');
}

export async function saveLiability(
  _state: RecordFormState,
  form: FormData,
): Promise<RecordFormState> {
  const user = await requireUser();
  const parsed = parseLiabilityForm(form, currencyCodes());
  if (!parsed.ok) return { errors: parsed.errors };
  const id = String(form.get('id') ?? '');
  if (id) {
    if (!(await getLiability(user.id, id))) {
      return { errors: { form: 'This item no longer exists.' } };
    }
    await updateLiability(user.id, id, parsed.value);
  } else {
    await createLiability(user.id, parsed.value);
  }
  redirect('/debts');
}

export async function removeLiability(form: FormData): Promise<void> {
  const user = await requireUser();
  await archiveLiability(user.id, String(form.get('id') ?? ''));
  redirect('/debts');
}
