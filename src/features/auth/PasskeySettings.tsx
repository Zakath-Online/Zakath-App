'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { authClient } from './auth-client';
import { FormMessage } from './FormMessage';

export interface PasskeySummary {
  id: string;
  name: string | null;
  createdAt: Date | null;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

export function PasskeySettings({ passkeys }: { passkeys: PasskeySummary[] }) {
  const router = useRouter();
  const [error, setError] = useState<string>();

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Sign in with your fingerprint, face or device PIN instead of a password.
      </p>
      {passkeys.length > 0 && (
        <ul className="divide-y divide-sand text-sm">
          {passkeys.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2">
              <span>
                {p.name || 'Passkey'}
                {p.createdAt && (
                  <span className="text-muted"> · added {dateFormat.format(p.createdAt)}</span>
                )}
              </span>
              <Button
                variant="ghost"
                className="min-h-0 px-2 py-1"
                onClick={async () => {
                  const { error } = await authClient.passkey.deletePasskey({ id: p.id });
                  if (error) setError('That passkey could not be removed.');
                  else router.refresh();
                }}
              >
                Remove<span className="sr-only"> {p.name || 'passkey'}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button
        variant="secondary"
        onClick={async () => {
          setError(undefined);
          const result = await authClient.passkey.addPasskey({
            name: navigator.platform || 'This device',
          });
          if (result?.error) setError('The passkey was not added.');
          else router.refresh();
        }}
      >
        Add a passkey
      </Button>
    </div>
  );
}
