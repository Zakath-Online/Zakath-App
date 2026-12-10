'use client';

import Link from 'next/link';
import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';
import { MIN_PASSWORD_LENGTH } from './SignUpForm';

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get('password'));
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      return;
    }
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword, token });
    setPending(false);
    if (error) setError('This link has expired or was already used. Please ask for a new one.');
    else setDone(true);
  }

  if (done) {
    return (
      <p>
        Your password has been changed.{' '}
        <Link href="/sign-in" className="text-emerald-700 underline">
          Sign in
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <TextField
        id="password"
        name="password"
        type="password"
        label="New password"
        description={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        autoComplete="new-password"
        required
      />
      <Button type="submit" disabled={pending}>
        Change password
      </Button>
    </form>
  );
}
