/** A plain link, so Google sign-in works without JavaScript. */
export function GoogleButton({ next = '/dashboard' }: { next?: string }) {
  return (
    <a
      href={`/api/auth/google?next=${encodeURIComponent(next)}`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-emerald-900 px-5 py-2.5 text-sm font-semibold text-emerald-900 no-underline hover:bg-emerald-50"
    >
      Continue with Google
    </a>
  );
}
