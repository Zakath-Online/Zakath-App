import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const inputClass =
  'block w-full min-h-11 rounded-lg border border-sand bg-white px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-emerald-700 aria-[invalid=true]:border-danger';

export function TextField({
  id,
  label,
  description,
  error,
  prefix,
  hideLabel = false,
  className,
  ...inputProps
}: Omit<ComponentProps<'input'>, 'id' | 'prefix'> & {
  id: string;
  label: string;
  description?: ReactNode;
  error?: string | undefined;
  prefix?: string;
  hideLabel?: boolean;
}) {
  const describedBy = [description && `${id}-description`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={cn('block text-sm font-medium text-ink', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      {description && (
        <p id={`${id}-description`} className="mt-1 text-sm text-muted">
          {description}
        </p>
      )}
      <div className={cn('relative', !hideLabel && 'mt-1.5')}>
        {prefix && (
          <span
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted"
            aria-hidden="true"
          >
            {prefix}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(inputClass, prefix && 'pl-14')}
          {...inputProps}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
