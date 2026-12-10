'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export function PasskeySignIn({ next = '/dashboard' }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        className="w-full"
        onClick={async () => {
          setError(undefined);
          const result = await authClient.signIn.passkey();
          if (result?.error) {
            setError('That passkey did not work. Try again, or sign in with your email.');
            return;
          }
          router.push(next);
          router.refresh();
        }}
      >
        Sign in with a passkey
      </Button>
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}
