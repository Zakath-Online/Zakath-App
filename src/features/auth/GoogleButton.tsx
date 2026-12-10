'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';

export function GoogleButton({ next = '/dashboard' }: { next?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="secondary"
      className="w-full"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const { error } = await authClient.signIn.social({
          provider: 'google',
          callbackURL: next,
        });
        if (error) setPending(false);
      }}
    >
      Continue with Google
    </Button>
  );
}
