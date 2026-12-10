import { describe, expect, it } from 'vitest';
import {
  authorizationUrl,
  codeChallenge,
  randomToken,
  tokenRequestBody,
} from '@/features/auth/google-oauth';

describe('Google OAuth', () => {
  it('computes the RFC 7636 S256 challenge', async () => {
    expect(await codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('builds the authorisation URL with state and PKCE', async () => {
    const url = new URL(
      await authorizationUrl('client', 'https://app.zakath.online', {
        state: 's1',
        verifier: 'v'.repeat(43),
        next: '/dashboard',
        expiresAt: 0,
      }),
    );
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://app.zakath.online/api/auth/google/callback',
    );
    expect(url.searchParams.get('state')).toBe('s1');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
  });

  it('sends the verifier when exchanging the code', () => {
    const body = tokenRequestBody('c', 'v', 'id', 'secret', 'https://app.zakath.online');
    expect(body.get('code_verifier')).toBe('v');
    expect(body.get('grant_type')).toBe('authorization_code');
  });

  it('generates unguessable tokens', () => {
    expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(randomToken());
  });
});
