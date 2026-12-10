import Link from 'next/link';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { getSession } from '@/server/session';
import { Logo } from './Logo';

const nav = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/assets', label: 'Own' },
  { href: '/debts', label: 'Owe' },
  { href: '/years', label: 'Years' },
  { href: '/help', label: 'Help' },
  { href: '/settings', label: 'Settings' },
] as const;

export async function AppHeader() {
  const session = await getSession();
  return (
    <header className="border-b border-sand bg-ivory">
      <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6">
        <Logo />
        {session && (
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-sm font-medium">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 no-underline hover:bg-emerald-50"
              >
                {item.label}
              </Link>
            ))}
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}
