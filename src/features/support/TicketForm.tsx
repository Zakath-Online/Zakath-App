'use client';

import { useActionState } from 'react';
import { SelectField } from '@/components/forms/SelectField';
import { TextAreaField } from '@/components/forms/TextAreaField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { createTicket, type TicketFormState } from './actions';
import { BODY_MAX, SUBJECT_MAX, TICKET_CATEGORIES } from './tickets';

export function TicketForm() {
  const [state, action, pending] = useActionState(createTicket, {} as TicketFormState);
  const errors = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <SelectField
        id="category"
        name="category"
        label="Topic"
        defaultValue=""
        error={errors.category}
      >
        <option value="" disabled>
          Choose a topic
        </option>
        {TICKET_CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </SelectField>
      <TextField
        id="subject"
        name="subject"
        label="Summary"
        maxLength={SUBJECT_MAX}
        required
        error={errors.subject}
      />
      <TextAreaField
        id="body"
        name="body"
        label="Message"
        description="Please do not include amounts, account numbers or passwords."
        maxLength={BODY_MAX}
        required
        error={errors.body}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send'}
      </Button>
    </form>
  );
}
