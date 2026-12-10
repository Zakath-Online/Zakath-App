'use client';

import { useState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    await authClient.requestPasswordReset({
      email: String(new FormData(event.currentTarget).get('email')),
      redirectTo: '/reset-password',
    });
    setPending(false);
    // Same message whether or not the address has an account.
    setSent(true);
  }

  if (sent) {
    return (
      <FormMessage tone="info">
        If that email has an account, we have sent it a link to reset the password.
      </FormMessage>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <Button type="submit" disabled={pending}>
        Send reset link
      </Button>
    </form>
  );
}
