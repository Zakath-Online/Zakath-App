'use client';

import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export const MIN_PASSWORD_LENGTH = 10;

export function SignUpForm({ next = '/onboarding' }: { next?: string }) {
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      return;
    }
    setPending(true);
    setError(undefined);
    const { error } = await authClient.signUp.email({
      name: String(form.get('name')),
      email,
      password,
      callbackURL: next,
    });
    setPending(false);
    if (error && error.status === 429) {
      setError('Too many attempts. Please wait a minute and try again.');
    } else if (error && error.code !== 'USER_ALREADY_EXISTS') {
      setError(error.message ?? 'Something went wrong. Please try again.');
    } else {
      // Same message whether or not the address already has an account.
      setSentTo(email);
    }
  }

  if (sentTo) {
    return (
      <FormMessage tone="info">
        {`Check ${sentTo} for a link to confirm your email. It may take a minute to arrive.`}
      </FormMessage>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <TextField id="name" name="name" label="Your name" autoComplete="name" required />
      <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        description={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        required
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  );
}
