// Support tickets (ADR 0011). Shared shape for Hawl, the website and Diwan.

export const TICKET_CATEGORIES = [
  { id: 'calculation', label: 'A question about a calculation' },
  { id: 'bug', label: 'Something is not working' },
  { id: 'account', label: 'My account or sign-in' },
  { id: 'data', label: 'My data: export, correction or deletion' },
  { id: 'complaint', label: 'A complaint' },
  { id: 'other', label: 'Something else' },
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number]['id'];
export type TicketStatus = 'new' | 'open' | 'waiting' | 'resolved';
export type TicketSource = 'app' | 'website';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  new: 'Received',
  open: 'Being looked at',
  waiting: 'Waiting for your reply',
  resolved: 'Resolved',
};

export interface Ticket {
  id: string;
  uid: string | null;
  email: string;
  name: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  source: TicketSource;
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketMessage {
  id: string;
  author: 'user' | 'admin';
  authorName: string;
  body: string;
  /** Internal notes are visible in Diwan only. */
  internal: boolean;
  createdAt: Date;
}

export const SUBJECT_MAX = 120;
export const BODY_MAX = 5000;

export type TicketField = 'category' | 'subject' | 'body';

export function parseNewTicket(
  form: FormData,
):
  | { ok: true; value: { category: TicketCategory; subject: string; body: string } }
  | { ok: false; errors: Partial<Record<TicketField, string>> } {
  const category = String(form.get('category') ?? '');
  const subject = String(form.get('subject') ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const errors: Partial<Record<TicketField, string>> = {};
  if (!TICKET_CATEGORIES.some((c) => c.id === category)) errors.category = 'Choose a topic.';
  if (!subject) errors.subject = 'Add a short summary.';
  else if (subject.length > SUBJECT_MAX) errors.subject = `Use ${SUBJECT_MAX} characters or fewer.`;
  const body = parseBody(form);
  if (!body.ok) errors.body = body.error;
  if (Object.keys(errors).length > 0 || !body.ok) return { ok: false, errors };
  return { ok: true, value: { category: category as TicketCategory, subject, body: body.value } };
}

export function parseBody(
  form: FormData,
): { ok: true; value: string } | { ok: false; error: string } {
  const body = String(form.get('body') ?? '').trim();
  if (!body) return { ok: false, error: 'Write your message.' };
  if (body.length > BODY_MAX) return { ok: false, error: `Use ${BODY_MAX} characters or fewer.` };
  return { ok: true, value: body };
}

/** A reply from the user reopens a ticket that was waiting on them or already resolved. */
export function statusAfterUserReply(status: TicketStatus): TicketStatus {
  return status === 'new' ? 'new' : 'open';
}
