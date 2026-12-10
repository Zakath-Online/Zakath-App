import { importPKCS8, SignJWT } from 'jose';
import type { ServiceAccount } from './config';

// OAuth access tokens for the service account, using the JWT-bearer grant. The Firebase Admin
// SDK does not run on Workers, so this replaces it. Tokens are cached per isolate until
// shortly before they expire.

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
const cache = new Map<string, { token: string; expiresAt: number }>();

export async function getAccessToken(
  account: ServiceAccount,
  fetchImpl: typeof fetch = fetch,
  now = Date.now(),
): Promise<string> {
  const cached = cache.get(account.client_email);
  if (cached && cached.expiresAt - 60_000 > now) return cached.token;

  const key = await importPKCS8(account.private_key, 'RS256');
  const issuedAt = Math.floor(now / 1000);
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(account.client_email)
    .setAudience(TOKEN_URL)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + 3600)
    .sign(key);

  const res = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`Google token request failed (${res.status})`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cache.set(account.client_email, {
    token: body.access_token,
    expiresAt: now + body.expires_in * 1000,
  });
  return body.access_token;
}
