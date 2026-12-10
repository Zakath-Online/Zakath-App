'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { verifyTwoFactor } from './actions';
import { StateMessage } from './StateMessage';
import type { AuthState } from './validation';

const idle: AuthState = { status: 'idle' };

export function TwoFactorForm({ next = '/dashboard' }: { next?: string }) {
  const [state, action, pending] = useActionState(verifyTwoFactor, idle);
  return (
    <form action={action} className="space-y-4" noValidate>
      <StateMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <TextField
        id="code"
        name="code"
        label="Code"
        description="The 6-digit code from your authenticator app, or one of your backup codes."
        inputMode="text"
        autoComplete="one-time-code"
        required
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Checking…' : 'Continue'}
      </Button>
    </form>
  );
}
