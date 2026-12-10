import { decodeJwt, importX509, jwtVerify, type JWTPayload } from 'jose';
import { getAccessToken } from './access-token';
import type { FirebaseConfig } from './config';

// Firebase Authentication over the Identity Toolkit REST API (ADR 0010). User-facing calls
// use the public API key; account administration uses the service account.

export class IdentityError extends Error {
  constructor(readonly code: string) {
    super(`Firebase Authentication: ${code}`);
  }
}

export interface FirebaseAccount {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  disabled: boolean;
  /** Sessions that started before this moment are revoked. */
  validSince: Date | undefined;
  providers: string[];
  createdAt: Date;
  lastSignInAt: Date | undefined;
  customClaims: Record<string, unknown>;
}

export interface SessionClaims {
  uid: string;
  email: string;
  name: string;
  authTime: Date;
}

/** Firebase session cookies last at most 14 days. */
export const SESSION_DAYS = 14;
const SESSION_KEYS_URL = 'https://www.googleapis.com/identitytoolkit/v3/relyingparty/publicKeys';

export function createIdentity(config: FirebaseConfig, fetchImpl: typeof fetch = fetch) {
  const base = config.authEmulatorHost
    ? `http://${config.authEmulatorHost}/identitytoolkit.googleapis.com/v1`
    : 'https://identitytoolkit.googleapis.com/v1';
  const project = `${base}/projects/${config.projectId}`;

  async function post<T>(url: string, body: unknown, asAdmin: boolean): Promise<T> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (asAdmin) {
      headers.authorization = config.authEmulatorHost
        ? 'Bearer owner'
        : `Bearer ${await getAccessToken(config.serviceAccount!, fetchImpl)}`;
    } else {
      url += `${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(config.apiKey)}`;
    }
    const res = await fetchImpl(url, { method: 'POST', headers, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
    if (!res.ok) {
      // Messages look like "WEAK_PASSWORD : Password should be at least 6 characters".
      throw new IdentityError(json.error?.message?.split(' ')[0] ?? `HTTP_${res.status}`);
    }
    return json;
  }

  type TokenResponse = { idToken: string; localId: string };

  return {
    signUp(email: string, password: string, displayName: string) {
      return post<TokenResponse>(
        `${base}/accounts:signUp`,
        { email, password, displayName, returnSecureToken: true },
        false,
      );
    },

    signInWithPassword(email: string, password: string) {
      return post<TokenResponse>(
        `${base}/accounts:signInWithPassword`,
        { email, password, returnSecureToken: true },
        false,
      );
    },

    /** Exchanges a Google ID token from our own OAuth flow for a Firebase sign-in. */
    signInWithGoogle(googleIdToken: string, requestUri: string) {
      return post<TokenResponse & { email?: string; needConfirmation?: boolean }>(
        `${base}/accounts:signInWithIdp`,
        {
          postBody: `id_token=${encodeURIComponent(googleIdToken)}&providerId=google.com`,
          requestUri,
          returnSecureToken: true,
          returnIdpCredential: true,
        },
        false,
      );
    },

    /** Firebase sends the verification email itself. */
    sendVerificationEmail(idToken: string) {
      return post(`${base}/accounts:sendOobCode`, { requestType: 'VERIFY_EMAIL', idToken }, false);
    },

    /** Firebase sends the reset email; it reveals nothing about whether the account exists. */
    async sendPasswordReset(email: string) {
      try {
        await post(`${base}/accounts:sendOobCode`, { requestType: 'PASSWORD_RESET', email }, false);
      } catch (e) {
        if (!(e instanceof IdentityError && e.code === 'EMAIL_NOT_FOUND')) throw e;
      }
    },

    async createSessionCookie(idToken: string): Promise<string> {
      const { sessionCookie } = await post<{ sessionCookie: string }>(
        `${project}:createSessionCookie`,
        { idToken, validDuration: String(SESSION_DAYS * 24 * 60 * 60) },
        true,
      );
      return sessionCookie;
    },

    /** Checks the cookie's signature, issuer, audience and expiry. Revocation is separate. */
    async verifySessionCookie(cookie: string): Promise<SessionClaims | null> {
      try {
        const claims = config.authEmulatorHost
          ? checkClaims(decodeJwt(cookie), config.projectId)
          : await verifySigned(cookie, config.projectId, fetchImpl);
        return claims;
      } catch {
        return null;
      }
    },

    async getAccount(uid: string): Promise<FirebaseAccount | null> {
      const { users } = await post<{ users?: RawAccount[] }>(
        `${project}/accounts:lookup`,
        { localId: [uid] },
        true,
      );
      return users?.[0] ? toAccount(users[0]) : null;
    },

    async findAccountByEmail(email: string): Promise<FirebaseAccount | null> {
      const { users } = await post<{ users?: RawAccount[] }>(
        `${project}/accounts:lookup`,
        { email: [email] },
        true,
      );
      return users?.[0] ? toAccount(users[0]) : null;
    },

    /** Ends every session: cookies issued before now stop working at the next check. */
    revokeSessions(uid: string) {
      return post(
        `${project}/accounts:update`,
        { localId: uid, validSince: String(Math.floor(Date.now() / 1000)) },
        true,
      );
    },

    setDisabled(uid: string, disabled: boolean) {
      return post(`${project}/accounts:update`, { localId: uid, disableUser: disabled }, true);
    },

    deleteAccount(uid: string) {
      return post(`${project}/accounts:delete`, { localId: uid }, true);
    },
  };
}

export type Identity = ReturnType<typeof createIdentity>;

interface RawAccount {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  disabled?: boolean;
  validSince?: string;
  providerUserInfo?: { providerId: string }[];
  passwordHash?: string;
  createdAt?: string;
  lastLoginAt?: string;
  customAttributes?: string;
}

export function toAccount(raw: RawAccount): FirebaseAccount {
  const providers = (raw.providerUserInfo ?? []).map((p) => p.providerId);
  return {
    uid: raw.localId,
    email: raw.email ?? '',
    emailVerified: raw.emailVerified ?? false,
    displayName: raw.displayName ?? '',
    disabled: raw.disabled ?? false,
    validSince: raw.validSince ? new Date(Number(raw.validSince) * 1000) : undefined,
    providers,
    createdAt: new Date(Number(raw.createdAt ?? 0)),
    lastSignInAt: raw.lastLoginAt ? new Date(Number(raw.lastLoginAt)) : undefined,
    customClaims: raw.customAttributes
      ? (JSON.parse(raw.customAttributes) as Record<string, unknown>)
      : {},
  };
}

/** A session is usable only if the account is active and the session postdates any revocation. */
export function isSessionValid(claims: SessionClaims, account: FirebaseAccount | null): boolean {
  if (!account || account.disabled) return false;
  if (account.validSince && claims.authTime < account.validSince) return false;
  return true;
}

export function checkClaims(payload: JWTPayload, projectId: string, now = Date.now()) {
  if (payload.iss !== `https://session.firebase.google.com/${projectId}`) throw new Error('iss');
  if (payload.aud !== projectId) throw new Error('aud');
  if (!payload.exp || payload.exp * 1000 <= now) throw new Error('exp');
  if (!payload.sub) throw new Error('sub');
  const authTime = Number((payload as { auth_time?: number }).auth_time ?? 0);
  return {
    uid: payload.sub,
    email: String((payload as { email?: string }).email ?? ''),
    name: String((payload as { name?: string }).name ?? ''),
    authTime: new Date(authTime * 1000),
  } satisfies SessionClaims;
}

let keyCache: { keys: Record<string, string>; expiresAt: number } | undefined;

async function verifySigned(cookie: string, projectId: string, fetchImpl: typeof fetch) {
  if (!keyCache || keyCache.expiresAt < Date.now()) {
    const res = await fetchImpl(SESSION_KEYS_URL);
    const maxAge = Number(
      /max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600,
    );
    keyCache = {
      keys: (await res.json()) as Record<string, string>,
      expiresAt: Date.now() + maxAge * 1000,
    };
  }
  const keys = keyCache.keys;
  const { payload } = await jwtVerify(
    cookie,
    async (header) => {
      const cert = header.kid ? keys[header.kid] : undefined;
      if (!cert) throw new Error('Unknown signing key');
      return importX509(cert, 'RS256');
    },
    { algorithms: ['RS256'] },
  );
  return checkClaims(payload, projectId);
}
