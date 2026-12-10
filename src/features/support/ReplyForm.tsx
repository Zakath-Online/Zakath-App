'use client';

import { useActionState } from 'react';
import { TextAreaField } from '@/components/forms/TextAreaField';
import { Button } from '@/components/ui/Button';
import { replyTicket, type TicketFormState } from './actions';
import { BODY_MAX } from './tickets';

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(replyTicket, {} as TicketFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="ticketId" value={ticketId} />
      <TextAreaField
        id="reply"
        name="body"
        label="Your reply"
        maxLength={BODY_MAX}
        required
        error={state.errors?.body}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send reply'}
      </Button>
    </form>
  );
}
