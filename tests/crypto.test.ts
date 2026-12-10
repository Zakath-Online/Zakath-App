// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  createDataKey,
  decryptJson,
  encryptJson,
  importKek,
  unwrapDataKey,
} from '@/server/crypto';

const kekSecret = btoa(String.fromCharCode(...new Uint8Array(32).map((_, i) => i + 1)));

describe('envelope encryption', () => {
  it('round-trips a value through a wrapped data key', async () => {
    const kek = await importKek(kekSecret);
    const { wrappedKey } = await createDataKey(kek, 'user-1');
    const key = await unwrapDataKey(kek, wrappedKey, 'user-1');
    const sealed = await encryptJson(key, { amount: '1250.50' }, 'holding:h1:user-1');

    expect(sealed).toMatch(/^v1\.[\w-]+\.[\w-]+$/);
    expect(sealed).not.toContain('1250');
    await expect(decryptJson(key, sealed, 'holding:h1:user-1')).resolves.toEqual({
      amount: '1250.50',
    });
  });

  it('uses a fresh IV each time', async () => {
    const kek = await importKek(kekSecret);
    const { key } = await createDataKey(kek, 'user-1');
    const a = await encryptJson(key, 'same', 'ctx');
    const b = await encryptJson(key, 'same', 'ctx');
    expect(a).not.toBe(b);
  });

  it('rejects a payload moved to another record or user', async () => {
    const kek = await importKek(kekSecret);
    const { key } = await createDataKey(kek, 'user-1');
    const sealed = await encryptJson(key, { amount: '1' }, 'holding:h1:user-1');
    await expect(decryptJson(key, sealed, 'holding:h2:user-1')).rejects.toThrow();
    await expect(decryptJson(key, sealed, 'holding:h1:user-2')).rejects.toThrow();
  });

  it("refuses to unwrap another user's data key", async () => {
    const kek = await importKek(kekSecret);
    const { wrappedKey } = await createDataKey(kek, 'user-1');
    await expect(unwrapDataKey(kek, wrappedKey, 'user-2')).rejects.toThrow();
  });

  it('refuses a data key wrapped by a different KEK', async () => {
    const kek = await importKek(kekSecret);
    const otherKek = await importKek(btoa('x'.repeat(32)));
    const { wrappedKey } = await createDataKey(kek, 'user-1');
    await expect(unwrapDataKey(otherKek, wrappedKey, 'user-1')).rejects.toThrow();
  });

  it('rejects a KEK of the wrong length', async () => {
    await expect(importKek(btoa('short'))).rejects.toThrow(/32 bytes/);
  });
});
