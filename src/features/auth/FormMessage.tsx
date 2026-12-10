export function FormMessage({ tone, children }: { tone: 'error' | 'info'; children: string }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'rounded-lg bg-danger-bg px-4 py-3 text-sm font-medium text-danger'
          : 'rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
      }
    >
      {children}
    </p>
  );
}
