import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { TicketForm } from '@/features/support/TicketForm';
import { STATUS_LABELS } from '@/features/support/tickets';
import { requireUser } from '@/server/session';
import { listMyTickets } from '@/server/tickets';

export const metadata: Metadata = { title: 'Help' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export default async function HelpPage() {
  const user = await requireUser();
  const tickets = await listMyTickets(user.id);
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Help</h1>
      <Card className="space-y-4">
        <h2 className="text-xl">Ask a question or report a problem</h2>
        <p className="text-muted">
          A member of the Zakath Online team reads every message. We reply here and by email.
        </p>
        <TicketForm />
      </Card>
      {tickets.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-xl">Your requests</h2>
          <ul className="divide-y divide-sand">
            {tickets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/help/${t.id}`} className="font-medium text-emerald-800 underline">
                  {t.subject}
                </Link>
                <span className="text-sm text-muted">
                  {STATUS_LABELS[t.status]} · {dateFormat.format(t.updatedAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
