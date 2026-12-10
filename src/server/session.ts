import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/server/auth';

export async function getSession() {
  // Read headers first: it marks the page dynamic before any secret is needed at build time.
  const requestHeaders = await headers();
  const auth = await getAuth();
  return auth.api.getSession({ headers: requestHeaders });
}

/** The signed-in, verified user, or a redirect to sign-in. Use in every protected page. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect('/sign-in');
  return session.user;
}
