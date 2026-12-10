import 'server-only';
import { betterAuth } from 'better-auth';
import { eq } from 'drizzle-orm';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { passkey } from '@better-auth/passkey';
import { nextCookies } from 'better-auth/next-js';
import { twoFactor } from 'better-auth/plugins/two-factor';
import * as schema from '@/db/schema';
import { createDb, getEnv } from '@/server/db';
import { createEmailSender, resetPasswordEmail, verificationEmail } from '@/server/email';

/** Auth configuration (ADR 0007). Apple sign-in is deferred. */
function createAuth(env: CloudflareEnv) {
  const sendEmail = createEmailSender(env);
  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : {};

  return betterAuth({
    appName: 'Zakath Online',
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(createDb(env.DB), { provider: 'sqlite', schema }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => sendEmail(resetPasswordEmail(user.email, url)),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => sendEmail(verificationEmail(user.email, url)),
    },
    socialProviders: google,
    user: {
      deleteUser: {
        enabled: true,
        // Crypto-shred first: without the data key, encrypted payloads in backups are unreadable.
        // Every other row is removed by ON DELETE CASCADE when the user row goes (ADR 0009).
        beforeDelete: async (user) => {
          await createDb(env.DB).delete(schema.userKey).where(eq(schema.userKey.userId, user.id));
        },
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
        // Never attach Google to a local account whose email was not verified: whoever
        // registered it might not own the address.
        requireLocalEmailVerified: true,
      },
    },
    rateLimit: { enabled: true, storage: 'database' },
    telemetry: { enabled: false },
    plugins: [
      twoFactor({ issuer: 'Zakath Online' }),
      passkey({
        rpID: new URL(env.BETTER_AUTH_URL).hostname,
        rpName: 'Zakath Online',
        origin: new URL(env.BETTER_AUTH_URL).origin,
      }),
      // Must stay last so cookies set by the plugins above reach the response.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const instances = new WeakMap<CloudflareEnv, Auth>();

export async function getAuth(): Promise<Auth> {
  const env = await getEnv();
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}

export async function isGoogleEnabled(): Promise<boolean> {
  const env = await getEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export async function hasPassword(userId: string): Promise<boolean> {
  const env = await getEnv();
  const row = await createDb(env.DB).query.account.findFirst({
    where: (a, { and, eq: equals }) =>
      and(equals(a.userId, userId), equals(a.providerId, 'credential')),
  });
  return Boolean(row);
}

export async function listPasskeys(userId: string) {
  const env = await getEnv();
  return createDb(env.DB).query.passkey.findMany({
    where: (p, { eq: equals }) => equals(p.userId, userId),
    columns: { id: true, name: true, createdAt: true },
  });
}
