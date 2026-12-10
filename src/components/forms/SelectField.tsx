import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { inputClass } from './TextField';

export function SelectField({
  id,
  label,
  description,
  error,
  className,
  children,
  ...props
}: ComponentProps<'select'> & {
  id: string;
  label: string;
  description?: string;
  error?: string | undefined;
}) {
  const describedBy = [description && `${id}-description`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {description && (
        <p id={`${id}-description`} className="mt-1 text-sm text-muted">
          {description}
        </p>
      )}
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(inputClass, 'mt-1.5')}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
