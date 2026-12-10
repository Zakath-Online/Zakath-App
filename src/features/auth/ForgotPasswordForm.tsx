'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { forgotPassword } from './actions';
import { StateMessage } from './StateMessage';
import type { AuthState } from './validation';

const idle: AuthState = { status: 'idle' };

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPassword, idle);
  if (state.status === 'success') return <StateMessage state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <StateMessage state={state} />
      <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  );
}
