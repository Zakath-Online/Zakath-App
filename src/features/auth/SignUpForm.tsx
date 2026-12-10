'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { signUp } from './actions';
import { StateMessage } from './StateMessage';
import { PASSWORD_MIN, type AuthState } from './validation';

const idle: AuthState = { status: 'idle' };

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, idle);
  if (state.status === 'success') return <StateMessage state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <StateMessage state={state} />
      <TextField id="name" name="name" label="Your name" autoComplete="name" required />
      <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        description={`At least ${PASSWORD_MIN} characters.`}
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        required
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  );
}
