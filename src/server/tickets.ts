import 'server-only';
import type { Ticket, TicketCategory, TicketMessage } from '@/features/support/tickets';
import { statusAfterUserReply } from '@/features/support/tickets';
import { auditWrite } from '@/server/audit';
import { getFirebase } from '@/server/firebase';
import { assertRecordId } from '@/server/records';
import type { SessionUser } from '@/server/session';

type StoredTicket = Omit<Ticket, 'id'>;
type StoredMessage = Omit<TicketMessage, 'id'>;

/** The user's tickets, most recently updated first. */
export async function listMyTickets(userId: string): Promise<Ticket[]> {
  const { firestore } = await getFirebase();
  const docs = await firestore.query<StoredTicket>('', 'tickets', {
    where: [['uid', '==', userId]],
    orderBy: [['updatedAt', 'desc']],
  });
  return docs.map((d) => ({ id: d.id, ...d.data }));
}

/** A ticket and its messages, only if it belongs to the user. Internal notes are left out. */
export async function getMyTicket(userId: string, id: string) {
  try {
    assertRecordId(id);
  } catch {
    return undefined;
  }
  const { firestore } = await getFirebase();
  const doc = await firestore.get<StoredTicket>(`tickets/${id}`);
  if (!doc || doc.data.uid !== userId) return undefined;
  const messages = (await firestore.list<StoredMessage>(`tickets/${id}/messages`))
    .map((m) => ({ id: m.id, ...m.data }))
    .filter((m) => !m.internal)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return { ticket: { id: doc.id, ...doc.data } satisfies Ticket, messages };
}

export async function openTicket(
  user: SessionUser,
  input: { category: TicketCategory; subject: string; body: string },
): Promise<string> {
  const { firestore } = await getFirebase();
  const id = crypto.randomUUID();
  const now = new Date();
  await firestore.commit([
    firestore.create(`tickets/${id}`, {
      uid: user.id,
      email: user.email,
      name: user.name,
      category: input.category,
      subject: input.subject,
      status: 'new',
      source: 'app',
      createdAt: now,
      updatedAt: now,
    } satisfies StoredTicket),
    firestore.create(`tickets/${id}/messages/${crypto.randomUUID()}`, {
      author: 'user',
      authorName: user.name,
      body: input.body,
      internal: false,
      createdAt: now,
    } satisfies StoredMessage),
    auditWrite(firestore, user.id, 'ticket.opened'),
  ]);
  return id;
}

export async function replyToTicket(user: SessionUser, ticket: Ticket, body: string) {
  const { firestore } = await getFirebase();
  const now = new Date();
  await firestore.commit([
    firestore.create(`tickets/${ticket.id}/messages/${crypto.randomUUID()}`, {
      author: 'user',
      authorName: user.name,
      body,
      internal: false,
      createdAt: now,
    } satisfies StoredMessage),
    firestore.update(`tickets/${ticket.id}`, {
      status: statusAfterUserReply(ticket.status),
      updatedAt: now,
    }),
  ]);
}
