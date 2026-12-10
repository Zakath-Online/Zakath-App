import { IdentityError } from '@/firebase/identity';

export type AuthState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string };

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export function parseSignUp(
  form: FormData,
): { ok: true; name: string; email: string; password: string } | { ok: false; message: string } {
  const name = String(form.get('name') ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!name || name.length > 100) return { ok: false, message: 'Enter your name.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { ok: false, message: 'Enter a valid email address.' };
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    return {
      ok: false,
      message: `Use a password of ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`,
    };
  return { ok: true, name, email, password };
}

/** Plain-language messages for Firebase Authentication errors. Never reveals which part was wrong. */
export function identityMessage(error: unknown): string {
  const code = error instanceof IdentityError ? error.code : '';
  switch (code) {
    case 'EMAIL_EXISTS':
      return 'An account with this email already exists. Sign in instead.';
    case 'INVALID_LOGIN_CREDENTIALS':
    case 'INVALID_PASSWORD':
    case 'EMAIL_NOT_FOUND':
      return 'That email and password do not match an account.';
    case 'TOO_MANY_ATTEMPTS_TRY_LATER':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'USER_DISABLED':
      return 'This account has been disabled. Please contact support.';
    case 'WEAK_PASSWORD':
      return `Use a password of at least ${PASSWORD_MIN} characters.`;
    default:
      return 'Something went wrong. Please try again.';
  }
}
