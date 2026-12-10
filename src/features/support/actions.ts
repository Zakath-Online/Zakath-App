'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/server/session';
import { getMyTicket, openTicket, replyToTicket } from '@/server/tickets';
import { parseBody, parseNewTicket, type TicketField } from './tickets';

export interface TicketFormState {
  errors?: Partial<Record<TicketField, string>>;
}

export async function createTicket(
  _prev: TicketFormState,
  form: FormData,
): Promise<TicketFormState> {
  const user = await requireUser();
  const parsed = parseNewTicket(form);
  if (!parsed.ok) return { errors: parsed.errors };
  const id = await openTicket(user, parsed.value);
  redirect(`/help/${id}`);
}

export async function replyTicket(
  _prev: TicketFormState,
  form: FormData,
): Promise<TicketFormState> {
  const user = await requireUser();
  const found = await getMyTicket(user.id, String(form.get('ticketId') ?? ''));
  if (!found) redirect('/help');
  const body = parseBody(form);
  if (!body.ok) return { errors: { body: body.error } };
  await replyToTicket(user, found.ticket, body.value);
  revalidatePath(`/help/${found.ticket.id}`);
  return {};
}
