import { describe, expect, it, vi } from 'vitest';
import {
  checkClaims,
  createIdentity,
  IdentityError,
  isSessionValid,
  toAccount,
} from '@/firebase/identity';

const config = { projectId: 'p1', apiKey: 'key', authEmulatorHost: '127.0.0.1:9099' };
const now = Date.parse('2026-12-11T00:00:00Z');
const claims = {
  iss: 'https://session.firebase.google.com/p1',
  aud: 'p1',
  sub: 'u1',
  exp: now / 1000 + 60,
  auth_time: now / 1000 - 60,
  email: 'a@b.co',
  name: 'Aisha',
};

describe('checkClaims', () => {
  it('accepts a session cookie for this project', () => {
    expect(checkClaims(claims, 'p1', now)).toEqual({
      uid: 'u1',
      email: 'a@b.co',
      name: 'Aisha',
      authTime: new Date(now - 60_000),
    });
  });

  it.each([
    ['another project', { aud: 'p2' }],
    ['an ID token issuer', { iss: 'https://securetoken.google.com/p1' }],
    ['an expired cookie', { exp: now / 1000 - 1 }],
    ['no subject', { sub: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(() => checkClaims({ ...claims, ...change }, 'p1', now)).toThrow();
  });
});

describe('isSessionValid', () => {
  const session = { uid: 'u1', email: '', name: '', authTime: new Date(now) };
  const account = toAccount({ localId: 'u1', createdAt: '0' });

  it('accepts an active account', () => {
    expect(isSessionValid(session, account)).toBe(true);
  });
  it('rejects deleted, disabled and revoked accounts', () => {
    expect(isSessionValid(session, null)).toBe(false);
    expect(isSessionValid(session, { ...account, disabled: true })).toBe(false);
    expect(isSessionValid(session, { ...account, validSince: new Date(now + 1000) })).toBe(false);
  });
});

describe('toAccount', () => {
  it('maps the lookup response', () => {
    const a = toAccount({
      localId: 'u1',
      email: 'a@b.co',
      emailVerified: true,
      providerUserInfo: [{ providerId: 'google.com' }, { providerId: 'password' }],
      createdAt: String(now),
      validSince: String(now / 1000),
      customAttributes: '{"admin":true}',
    });
    expect(a.providers).toEqual(['google.com', 'password']);
    expect(a.createdAt).toEqual(new Date(now));
    expect(a.validSince).toEqual(new Date(now));
    expect(a.customClaims).toEqual({ admin: true });
  });
});

describe('createIdentity', () => {
  it('signs in with the API key and maps errors to codes', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }), {
        status: 400,
      }),
    );
    const identity = createIdentity(config, fetchImpl);
    await expect(identity.signInWithPassword('a@b.co', 'x')).rejects.toEqual(
      new IdentityError('INVALID_LOGIN_CREDENTIALS'),
    );
    expect(fetchImpl.mock.calls[0]![0]).toBe(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=key',
    );
  });

  it('does not reveal unknown emails when resetting a password', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: { message: 'EMAIL_NOT_FOUND' } }), { status: 400 }),
      );
    await expect(createIdentity(config, fetchImpl).sendPasswordReset('x@y.z')).resolves.toBe(
      undefined,
    );
  });

  it('uses admin credentials for account administration', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}'));
    await createIdentity(config, fetchImpl).setDisabled('u1', true);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/p1/accounts:update',
    );
    expect(init.headers.authorization).toBe('Bearer owner');
    expect(JSON.parse(init.body)).toEqual({ localId: 'u1', disableUser: true });
  });
});
