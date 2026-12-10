import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { ReplyForm } from '@/features/support/ReplyForm';
import { STATUS_LABELS, TICKET_CATEGORIES } from '@/features/support/tickets';
import { cn } from '@/lib/cn';
import { requireUser } from '@/server/session';
import { getMyTicket } from '@/server/tickets';

export const metadata: Metadata = { title: 'Your request' };

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export default async function TicketPage({ params }: PageProps<'/help/[id]'>) {
  const user = await requireUser();
  const found = await getMyTicket(user.id, (await params).id);
  if (!found) notFound();
  const { ticket, messages } = found;
  const topic = TICKET_CATEGORIES.find((c) => c.id === ticket.category)?.label;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <p>
        <Link href="/help" className="text-emerald-700 underline">
          All requests
        </Link>
      </p>
      <div>
        <h1 className="text-3xl">{ticket.subject}</h1>
        <p className="mt-2 text-muted">
          {topic} · {STATUS_LABELS[ticket.status]}
        </p>
      </div>
      <ol className="space-y-4">
        {messages.map((m) => (
          <li key={m.id}>
            <Card className={cn(m.author === 'admin' && 'border-emerald-700/40 bg-emerald-50')}>
              <p className="text-sm font-semibold">
                {m.author === 'admin' ? `${m.authorName} · Zakath Online` : 'You'}
                <span className="font-normal text-muted">
                  {' '}
                  · {timeFormat.format(m.createdAt)} UTC
                </span>
              </p>
              <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
            </Card>
          </li>
        ))}
      </ol>
      <Card>
        <ReplyForm ticketId={ticket.id} />
      </Card>
    </div>
  );
}
