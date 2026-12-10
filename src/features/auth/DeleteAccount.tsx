'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

const CONFIRM_WORD = 'DELETE';

export function DeleteAccount({ needsPassword }: { needsPassword: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (String(form.get('confirm')).trim() !== CONFIRM_WORD) {
      setError(`Type ${CONFIRM_WORD} to confirm.`);
      return;
    }
    setPending(true);
    setError(undefined);
    const { error } = await authClient.deleteUser(
      needsPassword ? { password: String(form.get('password')) } : {},
    );
    setPending(false);
    if (!error) {
      router.push('/sign-in');
      router.refresh();
    } else if (error.code === 'SESSION_EXPIRED') {
      setError('For your safety, please sign out and sign in again, then delete your account.');
    } else if (error.code === 'INVALID_PASSWORD') {
      setError('That password is not right.');
    } else {
      setError('Your account could not be deleted. Please try again.');
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-muted">
        This permanently deletes your account, everything you have recorded, your Zakat years and
        payments. It cannot be undone. Download your data first if you want a copy.
      </p>
      {error && <FormMessage tone="error">{error}</FormMessage>}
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
        label={`Type ${CONFIRM_WORD} to confirm`}
        autoComplete="off"
        required
      />
      <Button type="submit" className="bg-danger hover:bg-danger/90" disabled={pending}>
        {pending ? 'Deleting…' : 'Delete my account'}
      </Button>
    </form>
  );
}
