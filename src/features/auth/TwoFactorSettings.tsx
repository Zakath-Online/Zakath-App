'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { confirmTwoFactor, startTwoFactorSetup, turnOffTwoFactor } from './actions';
import { StateMessage } from './StateMessage';
import type { AuthState } from './validation';

type Setup = { secret: string; uri: string; backupCodes: string[] };
const idle: AuthState = { status: 'idle' };

function CodeField({ id }: { id: string }) {
  return (
    <TextField
      id={id}
      name="code"
      label="Code"
      inputMode="numeric"
      autoComplete="one-time-code"
      required
    />
  );
}

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup>();
  const [starting, startTransition] = useTransition();
  const [confirmState, confirm, confirming] = useActionState(confirmTwoFactor, idle);
  const [offState, turnOff, turningOff] = useActionState(turnOffTwoFactor, idle);

  // The refreshed page passes the new `enabled`, which takes precedence over the setup view.
  useEffect(() => {
    if (confirmState.status === 'success' || offState.status === 'success') router.refresh();
  }, [confirmState.status, offState.status, router]);

  if (enabled) {
    return (
      // Clearing the finished setup stops it reappearing once two-step sign-in is off.
      <form action={turnOff} onSubmit={() => setSetup(undefined)} className="space-y-4" noValidate>
        <p className="text-sm text-muted">
          Two-step sign-in is on: after signing in you enter a code from your authenticator app. To
          turn it off, enter a current code or a backup code.
        </p>
        <StateMessage state={offState} />
        <CodeField id="2fa-off-code" />
        <Button type="submit" variant="secondary" disabled={turningOff}>
          Turn off two-step sign-in
        </Button>
      </form>
    );
  }

  if (setup) {
    return (
      <form action={confirm} className="space-y-4" noValidate>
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
        <StateMessage state={confirmState} />
        <CodeField id="2fa-setup-code" />
        <Button type="submit" disabled={confirming}>
          Turn on two-step sign-in
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Ask for a code from an authenticator app, such as Google Authenticator or 1Password, each
        time you sign in.
      </p>
      <Button
        variant="secondary"
        disabled={starting}
        onClick={() => startTransition(async () => setSetup(await startTwoFactorSetup()))}
      >
        Set up two-step sign-in
      </Button>
    </div>
  );
}
