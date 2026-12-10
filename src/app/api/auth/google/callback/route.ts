import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import {
  callbackUrl,
  GOOGLE_TOKEN_URL,
  OAUTH_CONTEXT,
  OAUTH_COOKIE,
  tokenRequestBody,
  type OAuthState,
} from '@/features/auth/google-oauth';
import { decryptJson, importKek } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';
import { startSession } from '@/server/session';

/** Finishes Google sign-in: checks state, swaps the code for an ID token, signs in to Firebase. */
export async function GET(request: NextRequest) {
  const { env, identity } = await getFirebase();
  const jar = await cookies();
  const sealed = jar.get(OAUTH_COOKIE)?.value;
  jar.delete({ name: OAUTH_COOKIE, path: '/api/auth/google' });
  const fail = () => NextResponse.redirect(new URL('/sign-in?error=google', env.APP_URL));

  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  if (!sealed || !code || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return fail();

  let saved: OAuthState;
  try {
    saved = await decryptJson<OAuthState>(
      await importKek(env.DATA_ENCRYPTION_KEY),
      sealed,
      OAUTH_CONTEXT,
    );
  } catch {
    return fail();
  }
  if (saved.expiresAt < Date.now() || saved.state !== params.get('state')) return fail();

  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: tokenRequestBody(
      code,
      saved.verifier,
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.APP_URL,
    ),
  });
  if (!tokenResponse.ok) return fail();
  const { id_token: googleIdToken } = (await tokenResponse.json()) as { id_token?: string };
  if (!googleIdToken) return fail();

  try {
    const { idToken, localId } = await identity.signInWithGoogle(
      googleIdToken,
      callbackUrl(env.APP_URL),
    );
    const outcome = await startSession(localId, idToken);
    const destination =
      outcome === 'two-factor' ? `/two-factor?next=${encodeURIComponent(saved.next)}` : saved.next;
    return NextResponse.redirect(new URL(destination, env.APP_URL));
  } catch {
    return fail();
  }
}
