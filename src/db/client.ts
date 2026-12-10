import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

/** Drizzle client for D1. Free of Next.js imports so the scheduled worker can use it. */
export function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}

export type Db = ReturnType<typeof createDb>;
