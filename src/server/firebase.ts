import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { firebaseConfig } from '@/firebase/config';
import { createFirestore, type Firestore } from '@/firebase/firestore';
import { createIdentity, type Identity } from '@/firebase/identity';

export async function getEnv(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env;
}

const clients = new WeakMap<CloudflareEnv, { firestore: Firestore; identity: Identity }>();

/** Firestore and Firebase Authentication clients for this Worker environment. */
export async function getFirebase() {
  const env = await getEnv();
  let found = clients.get(env);
  if (!found) {
    const config = firebaseConfig(env);
    found = { firestore: createFirestore(config), identity: createIdentity(config) };
    clients.set(env, found);
  }
  return { env, ...found };
}

export async function isGoogleEnabled(): Promise<boolean> {
  const env = await getEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
