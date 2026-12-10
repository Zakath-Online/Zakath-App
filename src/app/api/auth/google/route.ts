import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import {
  authorizationUrl,
  OAUTH_CONTEXT,
  OAUTH_COOKIE,
  OAUTH_SECONDS,
  randomToken,
} from '@/features/auth/google-oauth';
import { safeNextPath } from '@/lib/safe-redirect';
import { encryptJson, importKek } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';

/** Starts Google sign-in: remembers state and the PKCE verifier, then goes to Google. */
export async function GET(request: NextRequest) {
  const { env } = await getFirebase();
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(new URL('/sign-in', env.APP_URL));
  }
  const state = {
    state: randomToken(),
    verifier: randomToken(),
    next: safeNextPath(request.nextUrl.searchParams.get('next') ?? undefined, '/dashboard'),
    expiresAt: Date.now() + OAUTH_SECONDS * 1000,
  };
  const sealed = await encryptJson(await importKek(env.DATA_ENCRYPTION_KEY), state, OAUTH_CONTEXT);
  (await cookies()).set(OAUTH_COOKIE, sealed, {
    httpOnly: true,
    secure: env.APP_URL.startsWith('https://'),
    sameSite: 'lax',
    path: '/api/auth/google',
    maxAge: OAUTH_SECONDS,
  });
  return NextResponse.redirect(await authorizationUrl(env.GOOGLE_CLIENT_ID, env.APP_URL, state));
}
