import { FormMessage } from './FormMessage';
import type { AuthState } from './validation';

export function StateMessage({ state }: { state: AuthState }) {
  if (state.status === 'idle') return null;
  return (
    <FormMessage tone={state.status === 'error' ? 'error' : 'info'}>{state.message}</FormMessage>
  );
}
