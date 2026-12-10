import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createDb, type Db } from '@/db/client';

export { createDb, type Db };

export async function getEnv(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env;
}

export async function getDb(): Promise<Db> {
  return createDb((await getEnv()).DB);
}
