// Google sign-in with our own OAuth client (authorisation code + PKCE). The resulting Google
// ID token is handed to Firebase on the server, so the browser never loads Google's SDK.

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const OAUTH_COOKIE = 'hawl_oauth';
export const OAUTH_CONTEXT = 'google-oauth-state';
export const OAUTH_SECONDS = 10 * 60;

export interface OAuthState {
  state: string;
  verifier: string;
  next: string;
  expiresAt: number;
}

export const callbackUrl = (appUrl: string) => `${appUrl}/api/auth/google/callback`;

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function codeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

export async function authorizationUrl(clientId: string, appUrl: string, state: OAuthState) {
  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(appUrl),
    response_type: 'code',
    scope: 'openid email profile',
    state: state.state,
    code_challenge: await codeChallenge(state.verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

export function tokenRequestBody(
  code: string,
  verifier: string,
  clientId: string,
  clientSecret: string,
  appUrl: string,
) {
  return new URLSearchParams({
    code,
    code_verifier: verifier,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: callbackUrl(appUrl),
    grant_type: 'authorization_code',
  });
}
