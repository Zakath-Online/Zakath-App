import { describe, expect, it } from 'vitest';
import {
  base32Decode,
  base32Encode,
  generateBackupCodes,
  generateSecret,
  hashBackupCode,
  otpauthUri,
  totpAt,
  verifyTotp,
} from '@/lib/totp';

// RFC 6238 appendix B, SHA-1 secret "12345678901234567890", truncated to 6 digits.
const RFC_SECRET = base32Encode(new TextEncoder().encode('12345678901234567890'));

describe('TOTP', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1234567890, '005924'],
    [2000000000, '279037'],
  ])('matches the RFC 6238 vector at %i', async (time, code) => {
    expect(await totpAt(RFC_SECRET, time)).toBe(code);
  });

  it('accepts one step of drift and rejects more', async () => {
    const now = 1_000_000_000_000;
    const code = await totpAt(RFC_SECRET, now / 1000 - 30);
    expect(await verifyTotp(RFC_SECRET, code, now)).toBe(true);
    const old = await totpAt(RFC_SECRET, now / 1000 - 90);
    expect(await verifyTotp(RFC_SECRET, old, now)).toBe(false);
  });

  it('rejects malformed codes', async () => {
    expect(await verifyTotp(RFC_SECRET, 'abc123')).toBe(false);
    expect(await verifyTotp(RFC_SECRET, '12345')).toBe(false);
  });

  it('round-trips base32 and generates 160-bit secrets', () => {
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    expect(base32Decode(base32Encode(bytes))).toEqual(bytes);
    expect(generateSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });

  it('builds an otpauth URI', () => {
    const uri = new URL(otpauthUri('ABC', 'a@b.co'));
    expect(uri.protocol).toBe('otpauth:');
    expect(uri.searchParams.get('secret')).toBe('ABC');
    expect(uri.searchParams.get('issuer')).toBe('Hawl');
  });
});

describe('backup codes', () => {
  it('are unique and hash the same however they are typed', async () => {
    const codes = generateBackupCodes();
    expect(new Set(codes).size).toBe(10);
    expect(codes[0]).toMatch(/^[0-9a-f]{5}-[0-9a-f]{5}$/);
    expect(await hashBackupCode(' A1B2C-3D4E5 ')).toBe(await hashBackupCode('a1b2c3d4e5'));
  });
});
