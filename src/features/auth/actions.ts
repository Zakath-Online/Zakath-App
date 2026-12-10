'use server';

import { redirect } from 'next/navigation';
import { IdentityError } from '@/firebase/identity';
import { safeNextPath } from '@/lib/safe-redirect';
import { deleteAccountData } from '@/server/account';
import { getFirebase } from '@/server/firebase';
import {
  endSession,
  finishTwoFactorSession,
  getPendingTwoFactor,
  requireUser,
  startSession,
} from '@/server/session';
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  verifyTwoFactorCode,
} from '@/server/two-factor';
import { identityMessage, parseSignUp, type AuthState } from './validation';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = parseSignUp(form);
  if (!parsed.ok) return { status: 'error', message: parsed.message };
  const { identity } = await getFirebase();
  try {
    const { idToken } = await identity.signUp(parsed.email, parsed.password, parsed.name);
    await identity.sendVerificationEmail(idToken);
  } catch (e) {
    return { status: 'error', message: identityMessage(e) };
  }
  return {
    status: 'success',
    message: `We've sent a link to ${parsed.email}. Open it to verify your email, then sign in.`,
  };
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  const next = safeNextPath(text(form, 'next'), '/dashboard');
  if (!email || !password) return { status: 'error', message: 'Enter your email and password.' };

  const { identity } = await getFirebase();
  let outcome: 'signed-in' | 'two-factor';
  try {
    const { idToken, localId } = await identity.signInWithPassword(email, password);
    const account = await identity.getAccount(localId);
    if (!account?.emailVerified) {
      await identity.sendVerificationEmail(idToken);
      return {
        status: 'error',
        message: 'Please verify your email first. We have sent you a new link.',
      };
    }
    outcome = await startSession(localId, idToken);
  } catch (e) {
    return { status: 'error', message: identityMessage(e) };
  }
  redirect(outcome === 'two-factor' ? `/two-factor?next=${encodeURIComponent(next)}` : next);
}

export async function forgotPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, 'email').toLowerCase();
  if (!email) return { status: 'error', message: 'Enter your email address.' };
  const { identity } = await getFirebase();
  try {
    await identity.sendPasswordReset(email);
  } catch (e) {
    return { status: 'error', message: identityMessage(e) };
  }
  return {
    status: 'success',
    message: 'If an account uses that email, a link to choose a new password is on its way.',
  };
}

export async function verifyTwoFactor(_prev: AuthState, form: FormData): Promise<AuthState> {
  const pending = await getPendingTwoFactor();
  const next = safeNextPath(text(form, 'next'), '/dashboard');
  if (!pending) {
    return { status: 'error', message: 'That sign-in has expired. Please sign in again.' };
  }
  if (!(await verifyTwoFactorCode(pending.uid, text(form, 'code')))) {
    return {
      status: 'error',
      message: 'That code is not right. After five wrong codes, wait 15 minutes.',
    };
  }
  try {
    await finishTwoFactorSession(pending.idToken);
  } catch {
    return { status: 'error', message: 'That sign-in has expired. Please sign in again.' };
  }
  redirect(next);
}

export async function signOut() {
  await endSession();
  redirect('/sign-in');
}

export async function startTwoFactorSetup() {
  const user = await requireUser();
  return beginTwoFactorSetup(user.id, user.email);
}

export async function confirmTwoFactor(_prev: AuthState, form: FormData): Promise<AuthState> {
  const user = await requireUser();
  if (await confirmTwoFactorSetup(user.id, text(form, 'code'))) {
    return { status: 'success', message: 'Two-step sign-in is on.' };
  }
  return { status: 'error', message: 'That code is not right. Check your app and try again.' };
}

export async function turnOffTwoFactor(_prev: AuthState, form: FormData): Promise<AuthState> {
  const user = await requireUser();
  if (await disableTwoFactor(user.id, text(form, 'code'))) {
    return { status: 'success', message: 'Two-step sign-in is off.' };
  }
  return { status: 'error', message: 'That code is not right.' };
}

/** Sessions older than this must sign in again before deleting the account. */
const RECENT_SIGN_IN_MINUTES = 10;

export async function deleteAccount(_prev: AuthState, form: FormData): Promise<AuthState> {
  const user = await requireUser();
  if (text(form, 'confirm') !== 'DELETE') {
    return { status: 'error', message: 'Type DELETE to confirm.' };
  }
  const { identity } = await getFirebase();
  if (user.providers.includes('password')) {
    try {
      await identity.signInWithPassword(user.email, String(form.get('password') ?? ''));
    } catch (e) {
      if (e instanceof IdentityError)
        return { status: 'error', message: 'That password is not right.' };
      throw e;
    }
  } else if (Date.now() - user.signedInAt.getTime() > RECENT_SIGN_IN_MINUTES * 60_000) {
    return {
      status: 'error',
      message: 'For your safety, please sign out and sign in again, then delete your account.',
    };
  }
  await deleteAccountData(user.id);
  await endSession();
  redirect('/sign-in?deleted=1');
}
