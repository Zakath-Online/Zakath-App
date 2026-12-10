'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export function TwoFactorForm() {
  const router = useRouter();
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get('code')).replace(/\s/g, '');
    const trustDevice = form.get('trustDevice') === 'on';
    setPending(true);
    setError(undefined);
    const { error } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setPending(false);
    if (error) {
      setError(
        error.status === 429
          ? 'Too many attempts. Please wait and try again.'
          : 'That code is not right, or has expired.',
      );
      return;
    }
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <TextField
        id="code"
        name="code"
        label={useBackup ? 'Backup code' : '6-digit code from your authenticator app'}
        autoComplete="one-time-code"
        inputMode={useBackup ? 'text' : 'numeric'}
        required
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="trustDevice" className="size-4 accent-emerald-900" />
        Don&apos;t ask again on this device for 30 days
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? 'Checking…' : 'Continue'}
        </Button>
        <button
          type="button"
          className="text-sm text-emerald-700 underline"
          onClick={() => setUseBackup(!useBackup)}
        >
          {useBackup ? 'Use your authenticator app' : 'Use a backup code'}
        </button>
      </div>
    </form>
  );
}
