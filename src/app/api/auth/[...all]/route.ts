import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/server/auth';

async function handle(request: Request) {
  const auth = await getAuth();
  return auth.handler(request);
}

export const { GET, POST } = toNextJsHandler(handle);
