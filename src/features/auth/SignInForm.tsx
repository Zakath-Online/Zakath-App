'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export function SignInForm({ next = '/dashboard' }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    const { data, error } = await authClient.signIn.email({
      email: String(form.get('email')),
      password: String(form.get('password')),
      callbackURL: next,
    });
    setPending(false);
    // Two-factor accounts are sent on to /two-factor by the client plugin.
    if (data && 'twoFactorRedirect' in data && data.twoFactorRedirect) return;
    if (!error) {
      router.push(next);
      router.refresh();
    } else if (error.code === 'EMAIL_NOT_VERIFIED') {
      setError('Please confirm your email first. We have sent you a new link.');
    } else if (error.status === 429) {
      setError('Too many attempts. Please wait a minute and try again.');
    } else {
      setError('That email and password do not match an account.');
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <FormMessage tone="error">{error}</FormMessage>}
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
