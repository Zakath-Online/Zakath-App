/**
 * Envelope encryption for stored financial values (ADR 0008).
 *
 * Each user has a random AES-256-GCM data key. It is stored wrapped (encrypted) by the
 * key-encryption key (KEK), which exists only as a Worker secret. Payloads are encrypted with
 * the data key, and the caller's context string (record and user IDs) is bound as additional
 * authenticated data, so a payload copied to another row or user fails to decrypt.
 *
 * Format of an encrypted value: `v1.<base64url iv>.<base64url ciphertext+tag>`.
 */

const FORMAT_VERSION = 'v1';
const IV_BYTES = 12;
const KEY_BYTES = 32;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const normalised = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalised + '='.repeat((4 - (normalised.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function importAesKey(raw: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function seal(key: CryptoKey, plaintext: Uint8Array<ArrayBuffer>, context: string) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(context) },
    key,
    plaintext,
  );
  return `${FORMAT_VERSION}.${toBase64Url(iv)}.${toBase64Url(new Uint8Array(ciphertext))}`;
}

async function open(key: CryptoKey, sealed: string, context: string) {
  const [version, iv, ciphertext] = sealed.split('.');
  if (version !== FORMAT_VERSION || !iv || !ciphertext) {
    throw new Error('Unsupported encrypted value format');
  }
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv), additionalData: encoder.encode(context) },
    key,
    fromBase64(ciphertext),
  );
  return new Uint8Array(plaintext);
}

/** Imports the key-encryption key from its base64 secret. It must decode to exactly 32 bytes. */
export async function importKek(secret: string): Promise<CryptoKey> {
  const raw = fromBase64(secret.trim());
  if (raw.length !== KEY_BYTES) {
    throw new Error('DATA_ENCRYPTION_KEY must be 32 bytes, base64-encoded');
  }
  return importAesKey(raw);
}

const dataKeyContext = (userId: string) => `user-key:${userId}`;

/** Creates a new data key for a user. Store `wrappedKey`; never store the raw key. */
export async function createDataKey(
  kek: CryptoKey,
  userId: string,
): Promise<{ key: CryptoKey; wrappedKey: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const wrappedKey = await seal(kek, raw, dataKeyContext(userId));
  const key = await importAesKey(raw);
  raw.fill(0);
  return { key, wrappedKey };
}

/** Unwraps a stored data key. Fails if the wrapped key belongs to another user. */
export async function unwrapDataKey(
  kek: CryptoKey,
  wrappedKey: string,
  userId: string,
): Promise<CryptoKey> {
  const raw = await open(kek, wrappedKey, dataKeyContext(userId));
  const key = await importAesKey(raw);
  raw.fill(0);
  return key;
}

/** Encrypts a JSON-serialisable value. `context` must identify the record and its owner. */
export async function encryptJson(
  key: CryptoKey,
  value: unknown,
  context: string,
): Promise<string> {
  return seal(key, encoder.encode(JSON.stringify(value)), context);
}

/** Decrypts a value from `encryptJson` with the same context. */
export async function decryptJson<T>(key: CryptoKey, sealed: string, context: string): Promise<T> {
  return JSON.parse(decoder.decode(await open(key, sealed, context))) as T;
}
