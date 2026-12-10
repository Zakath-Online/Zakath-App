'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { deleteAccount } from './actions';
import { StateMessage } from './StateMessage';
import type { AuthState } from './validation';

const idle: AuthState = { status: 'idle' };

export function DeleteAccount({ needsPassword }: { needsPassword: boolean }) {
  const [state, action, pending] = useActionState(deleteAccount, idle);
  return (
    <form action={action} className="space-y-4" noValidate>
      <p className="text-sm text-muted">
        This permanently deletes your account, everything you have recorded, your Zakat years and
        payments. It cannot be undone. Download your data first if you want a copy.
      </p>
      <StateMessage state={state} />
      {needsPassword && (
        <TextField
          id="delete-password"
          name="password"
          type="password"
          label="Your password"
          autoComplete="current-password"
          required
        />
      )}
      <TextField
        id="confirm"
        name="confirm"
        label="Type DELETE to confirm"
        autoComplete="off"
        required
      />
      <Button type="submit" className="bg-danger hover:bg-danger/90" disabled={pending}>
        {pending ? 'Deleting…' : 'Delete my account'}
      </Button>
    </form>
  );
}
