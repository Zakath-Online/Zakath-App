import Link from 'next/link';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { getSession } from '@/server/session';
import { Logo } from './Logo';

export async function AppHeader() {
  const session = await getSession();
  return (
    <header className="border-b border-sand bg-ivory">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        {session && (
          <nav aria-label="Main" className="flex items-center gap-1 text-sm font-medium">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 no-underline hover:bg-emerald-50"
            >
              Dashboard
            </Link>
            <Link
              href="/settings"
              className="rounded-lg px-3 py-2 no-underline hover:bg-emerald-50"
            >
              Settings
            </Link>
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}
