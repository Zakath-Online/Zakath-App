'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { signIn } from './actions';
import { StateMessage } from './StateMessage';
import type { AuthState } from './validation';

const idle: AuthState = { status: 'idle' };

export function SignInForm({ next = '/dashboard' }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, idle);
  return (
    <form action={action} className="space-y-4" noValidate>
      <StateMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      <div className="flex items-center justify-between gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
        <Link href="/forgot-password" className="text-sm text-emerald-700 underline">
          Forgotten your password?
        </Link>
      </div>
    </form>
  );
}
