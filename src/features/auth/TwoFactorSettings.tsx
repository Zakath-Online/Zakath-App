'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

type Setup = { secret: string; uri: string; backupCodes: string[] };

export function TwoFactorSettings({
  enabled,
  hasPassword,
}: {
  enabled: boolean;
  hasPassword: boolean;
}) {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  if (!hasPassword) {
    return (
      <p className="text-sm text-muted">
        Two-step sign-in needs a password. You sign in with Google, so Google&apos;s own two-step
        settings protect your account.
      </p>
    );
  }

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    setPending(true);
    setError(undefined);
    const { data, error } = enabled
      ? await authClient.twoFactor.disable({ password })
      : await authClient.twoFactor.enable({ password });
    setPending(false);
    if (error || !data) {
      setError('That password is not right.');
      return;
    }
    if (enabled) {
      router.refresh();
      return;
    }
    const { totpURI, backupCodes } = data as { totpURI: string; backupCodes: string[] };
    setSetup({
      uri: totpURI,
      secret: new URL(totpURI).searchParams.get('secret') ?? '',
      backupCodes,
    });
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get('code')).replace(/\s/g, '');
    setPending(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (error) {
      setError('That code is not right. Check the time on your phone and try again.');
      return;
    }
    setSetup(undefined);
    router.refresh();
  }

  if (setup) {
    return (
      <form onSubmit={confirm} className="space-y-4" noValidate>
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          <li>
            In your authenticator app, add an account with this key:{' '}
            <code className="break-all rounded bg-sand px-1.5 py-0.5 text-ink">{setup.secret}</code>{' '}
            or{' '}
            <a href={setup.uri} className="text-emerald-700 underline">
              open it in the app
            </a>
            .
          </li>
          <li>
            Keep these backup codes somewhere safe. Each works once if you lose your phone:
            <ul className="mt-2 grid grid-cols-2 gap-1 font-mono">
              {setup.backupCodes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </li>
          <li>Enter the 6-digit code the app shows.</li>
        </ol>
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <TextField
          id="totp-code"
          name="code"
          label="Code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
        />
        <Button type="submit" disabled={pending}>
          Turn on two-step sign-in
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={start} className="space-y-4" noValidate>
      <p className="text-sm text-muted">
        {enabled
          ? 'Two-step sign-in is on: you enter a code from your authenticator app after your password.'
          : 'Ask for a code from an authenticator app after your password.'}
      </p>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <TextField
        id="2fa-password"
        name="password"
        type="password"
        label="Your password"
        autoComplete="current-password"
        required
      />
      <Button type="submit" variant="secondary" disabled={pending}>
        {enabled ? 'Turn off two-step sign-in' : 'Set up two-step sign-in'}
      </Button>
    </form>
  );
}
