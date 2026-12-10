import { getAccessToken } from './access-token';
import type { FirebaseConfig } from './config';
import { decodeFields, encodeFields, encodeValue, type FirestoreFields } from './values';

// A small Firestore client over the REST API, for servers that cannot run the Admin SDK.
// It authenticates as the service account, so security rules do not apply: every caller
// must scope paths to the signed-in user itself.

export interface Doc<T = Record<string, unknown>> {
  id: string;
  /** Path relative to the database root, e.g. `users/abc/holdings/xyz`. */
  path: string;
  data: T;
}

export interface Write {
  update?: { name: string; fields: FirestoreFields };
  delete?: string;
  updateMask?: { fieldPaths: string[] };
  currentDocument?: { exists: boolean };
}

type Operator = '==' | '<' | '<=' | '>' | '>=';
const OPERATORS: Record<Operator, string> = {
  '==': 'EQUAL',
  '<': 'LESS_THAN',
  '<=': 'LESS_THAN_OR_EQUAL',
  '>': 'GREATER_THAN',
  '>=': 'GREATER_THAN_OR_EQUAL',
};

export interface Query {
  where?: [field: string, op: Operator, value: unknown][];
  orderBy?: [field: string, direction: 'asc' | 'desc'][];
  limit?: number;
}

export class FirestoreError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
  ) {
    super(`Firestore request failed (${status}${code ? ` ${code}` : ''})`);
  }
}

const MAX_WRITES_PER_COMMIT = 500;

export function createFirestore(config: FirebaseConfig, fetchImpl: typeof fetch = fetch) {
  const database = `projects/${config.projectId}/databases/(default)`;
  const root = `${database}/documents`;
  const base = config.firestoreEmulatorHost
    ? `http://${config.firestoreEmulatorHost}/v1`
    : 'https://firestore.googleapis.com/v1';

  async function authorization() {
    if (config.firestoreEmulatorHost) return 'Bearer owner';
    if (!config.serviceAccount) throw new Error('No service account configured');
    return `Bearer ${await getAccessToken(config.serviceAccount, fetchImpl)}`;
  }

  async function call<T>(method: string, url: string, body?: unknown): Promise<T | null> {
    const res = await fetchImpl(url, {
      method,
      headers: {
        authorization: await authorization(),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      // Reads must see writes made earlier in the same request. React memoizes identical
      // GET fetches during a render unless they carry a signal, and Next.js may cache them.
      cache: 'no-store',
      signal: new AbortController().signal,
    });
    if (res.status === 404 && method === 'GET') return null;
    if (!res.ok) {
      const detail = (await res.json().catch(() => null)) as { error?: { status?: string } } | null;
      throw new FirestoreError(res.status, detail?.error?.status);
    }
    return (await res.json()) as T;
  }

  type RawDoc = { name: string; fields?: FirestoreFields };
  const toDoc = <T>(raw: RawDoc): Doc<T> => {
    const path = raw.name.slice(root.length + 1);
    return { id: path.slice(path.lastIndexOf('/') + 1), path, data: decodeFields(raw.fields) as T };
  };
  const name = (path: string) => `${root}/${path}`;

  const client = {
    async get<T>(path: string): Promise<Doc<T> | null> {
      const raw = await call<RawDoc>('GET', `${base}/${name(path)}`);
      return raw ? toDoc<T>(raw) : null;
    },

    /** Every document in a collection, following pages. */
    async list<T>(collectionPath: string): Promise<Doc<T>[]> {
      const docs: Doc<T>[] = [];
      let pageToken = '';
      do {
        const url = new URL(`${base}/${name(collectionPath)}`);
        url.searchParams.set('pageSize', '300');
        if (pageToken) url.searchParams.set('pageToken', pageToken);
        const page = await call<{ documents?: RawDoc[]; nextPageToken?: string }>(
          'GET',
          url.toString(),
        );
        docs.push(...(page?.documents ?? []).map((d) => toDoc<T>(d)));
        pageToken = page?.nextPageToken ?? '';
      } while (pageToken);
      return docs;
    },

    /** Runs a query on `collectionId` under `parentPath` ('' for top level). */
    async query<T>(parentPath: string, collectionId: string, q: Query = {}): Promise<Doc<T>[]> {
      const filters = (q.where ?? []).map(([field, op, value]) => ({
        fieldFilter: { field: { fieldPath: field }, op: OPERATORS[op], value: encodeValue(value) },
      }));
      const structuredQuery = {
        from: [{ collectionId }],
        ...(filters.length === 1 ? { where: filters[0] } : {}),
        ...(filters.length > 1 ? { where: { compositeFilter: { op: 'AND', filters } } } : {}),
        ...(q.orderBy
          ? {
              orderBy: q.orderBy.map(([field, dir]) => ({
                field: { fieldPath: field },
                direction: dir === 'asc' ? 'ASCENDING' : 'DESCENDING',
              })),
            }
          : {}),
        ...(q.limit ? { limit: q.limit } : {}),
      };
      const parent = parentPath ? `${root}/${parentPath}` : root;
      const rows = await call<{ document?: RawDoc }[]>('POST', `${base}/${parent}:runQuery`, {
        structuredQuery,
      });
      return (rows ?? []).flatMap((r) => (r.document ? [toDoc<T>(r.document)] : []));
    },

    /** Applies writes atomically (in chunks of 500 when there are more). */
    async commit(writes: Write[]) {
      for (let i = 0; i < writes.length; i += MAX_WRITES_PER_COMMIT) {
        await call('POST', `${base}/${database}/documents:commit`, {
          writes: writes.slice(i, i + MAX_WRITES_PER_COMMIT),
        });
      }
    },

    /** Replaces the document, creating it if needed. */
    set(path: string, data: Record<string, unknown>): Write {
      return { update: { name: name(path), fields: encodeFields(data) } };
    },
    /** Creates the document; the commit fails if it already exists. */
    create(path: string, data: Record<string, unknown>): Write {
      return { ...client.set(path, data), currentDocument: { exists: false } };
    },
    /** Updates only the given fields; the commit fails if the document does not exist. */
    update(path: string, data: Record<string, unknown>): Write {
      return {
        ...client.set(path, data),
        updateMask: { fieldPaths: Object.keys(data).filter((k) => data[k] !== undefined) },
        currentDocument: { exists: true },
      };
    },
    remove(path: string): Write {
      return { delete: name(path) };
    },

    /** Deletes a document and everything beneath it. */
    async removeTree(path: string) {
      const writes: Write[] = [];
      const collect = async (docPath: string) => {
        const ids =
          (await call<{ collectionIds?: string[] }>(
            'POST',
            `${base}/${name(docPath)}:listCollectionIds`,
            {
              pageSize: 100,
            },
          )) ?? {};
        for (const id of ids.collectionIds ?? []) {
          for (const child of await client.list(`${docPath}/${id}`)) await collect(child.path);
        }
        writes.push(client.remove(docPath));
      };
      await collect(path);
      await client.commit(writes);
    },
  };
  return client;
}

export type Firestore = ReturnType<typeof createFirestore>;
