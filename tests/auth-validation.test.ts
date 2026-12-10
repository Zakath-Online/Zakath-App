import { describe, expect, it } from 'vitest';
import { identityMessage, parseSignUp } from '@/features/auth/validation';
import { IdentityError } from '@/firebase/identity';

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe('parseSignUp', () => {
  it('normalises name and email', () => {
    expect(
      parseSignUp(form({ name: ' Aisha  R ', email: ' A@B.co ', password: 'long enough!' })),
    ).toEqual({ ok: true, name: 'Aisha R', email: 'a@b.co', password: 'long enough!' });
  });

  it.each([
    [{ name: '', email: 'a@b.co', password: 'long enough!' }],
    [{ name: 'A', email: 'nope', password: 'long enough!' }],
    [{ name: 'A', email: 'a@b.co', password: 'short' }],
  ])('rejects %o', (fields) => {
    expect(parseSignUp(form(fields)).ok).toBe(false);
  });
});

describe('identityMessage', () => {
  it('does not reveal whether the email or the password was wrong', () => {
    expect(identityMessage(new IdentityError('EMAIL_NOT_FOUND'))).toBe(
      identityMessage(new IdentityError('INVALID_PASSWORD')),
    );
  });
  it('falls back to a generic message', () => {
    expect(identityMessage(new Error('boom'))).toMatch(/Something went wrong/);
  });
});
