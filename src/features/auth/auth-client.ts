'use client';

import { passkeyClient } from '@better-auth/passkey/client';
import { twoFactorClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient({
      // A correct password on an account with two-factor turned on still needs a code.
      onTwoFactorRedirect() {
        // Runs outside React, where the router is not available.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = '/two-factor';
      },
    }),
    passkeyClient(),
  ],
});
