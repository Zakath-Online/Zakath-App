import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSessionValid, SESSION_DAYS } from '@/firebase/identity';
import { decryptJson, encryptJson, importKek } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';
import { isTwoFactorEnabled } from '@/server/two-factor';

// Sessions are Firebase session cookies (ADR 0010). When two-step sign-in is on, the fresh
// ID token waits in a short-lived encrypted cookie until the code is checked.

export const SESSION_COOKIE = 'hawl_session';
const PENDING_COOKIE = 'hawl_two_factor';
/** Firebase only turns ID tokens younger than five minutes into session cookies. */
const PENDING_SECONDS = 5 * 60;
const PENDING_CONTEXT = 'pending-two-factor';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  providers: string[];
  /** When this session's sign-in happened. */
  signedInAt: Date;
}

async function cookieOptions(maxAge: number) {
  const { env } = await getFirebase();
  return {
    httpOnly: true,
    secure: env.APP_URL.startsWith('https://'),
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

/** The signed-in user for this request, checked against Firebase once per request. */
export const getSession = cache(async (): Promise<{ user: SessionUser } | null> => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const { identity } = await getFirebase();
  const claims = await identity.verifySessionCookie(value);
  if (!claims) return null;
  const account = await identity.getAccount(claims.uid);
  if (!account || !isSessionValid(claims, account)) return null;
  return {
    user: {
      id: account.uid,
      email: account.email,
      name: account.displayName || claims.name || account.email.split('@')[0]!,
      emailVerified: account.emailVerified,
      providers: account.providers,
      signedInAt: claims.authTime,
    },
  };
});

/** The signed-in, verified user, or a redirect to sign-in. Use in every protected page. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || !session.user.emailVerified) redirect('/sign-in');
  return session.user;
}

/**
 * Starts a session from a fresh Firebase ID token, unless the account uses two-step sign-in,
 * in which case the token is parked until the code is entered.
 */
export async function startSession(
  uid: string,
  idToken: string,
): Promise<'signed-in' | 'two-factor'> {
  const { env, identity } = await getFirebase();
  const jar = await cookies();
  if (await isTwoFactorEnabled(uid)) {
    const kek = await importKek(env.DATA_ENCRYPTION_KEY);
    const sealed = await encryptJson(
      kek,
      { uid, idToken, expiresAt: Date.now() + PENDING_SECONDS * 1000 },
      PENDING_CONTEXT,
    );
    jar.set(PENDING_COOKIE, sealed, await cookieOptions(PENDING_SECONDS));
    return 'two-factor';
  }
  const sessionCookie = await identity.createSessionCookie(idToken);
  jar.set(SESSION_COOKIE, sessionCookie, await cookieOptions(SESSION_DAYS * 24 * 60 * 60));
  return 'signed-in';
}

/** The sign-in waiting for a two-step code, if any and not expired. */
export async function getPendingTwoFactor(): Promise<{ uid: string; idToken: string } | null> {
  const value = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!value) return null;
  const { env } = await getFirebase();
  try {
    const pending = await decryptJson<{ uid: string; idToken: string; expiresAt: number }>(
      await importKek(env.DATA_ENCRYPTION_KEY),
      value,
      PENDING_CONTEXT,
    );
    return pending.expiresAt > Date.now() ? pending : null;
  } catch {
    return null;
  }
}

/** Completes a parked sign-in after the code has been verified. */
export async function finishTwoFactorSession(idToken: string) {
  const { identity } = await getFirebase();
  const jar = await cookies();
  const sessionCookie = await identity.createSessionCookie(idToken);
  jar.delete(PENDING_COOKIE);
  jar.set(SESSION_COOKIE, sessionCookie, await cookieOptions(SESSION_DAYS * 24 * 60 * 60));
}

/** Signs out everywhere: revokes the account's sessions and clears the cookie. */
export async function endSession() {
  const session = await getSession();
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(PENDING_COOKIE);
  if (session) {
    const { identity } = await getFirebase();
    // The account may already be gone (deletion); the cookie is cleared either way.
    await identity.revokeSessions(session.user.id).catch(() => undefined);
  }
}
