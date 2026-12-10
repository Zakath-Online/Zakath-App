// Firebase settings from the Worker environment (ADR 0010). No Next.js imports, so the
// scheduled worker can use this too.

export interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export interface FirebaseConfig {
  projectId: string;
  /** Public web API key, used for Identity Toolkit calls made on a user's behalf. */
  apiKey: string;
  /** Absent only when both emulators are in use. */
  serviceAccount?: ServiceAccount;
  /** host:port of the Firestore emulator, for local development. */
  firestoreEmulatorHost?: string;
  /** host:port of the Authentication emulator, for local development. */
  authEmulatorHost?: string;
}

export function firebaseConfig(env: CloudflareEnv): FirebaseConfig {
  const serviceAccount = env.FIREBASE_SERVICE_ACCOUNT
    ? (JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) as ServiceAccount)
    : undefined;
  const config: FirebaseConfig = {
    projectId: env.FIREBASE_PROJECT_ID,
    apiKey: env.FIREBASE_API_KEY,
    ...(serviceAccount ? { serviceAccount } : {}),
    ...(env.FIRESTORE_EMULATOR_HOST ? { firestoreEmulatorHost: env.FIRESTORE_EMULATOR_HOST } : {}),
    ...(env.FIREBASE_AUTH_EMULATOR_HOST
      ? { authEmulatorHost: env.FIREBASE_AUTH_EMULATOR_HOST }
      : {}),
  };
  if (!config.serviceAccount && !(config.firestoreEmulatorHost && config.authEmulatorHost)) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is required outside the emulators');
  }
  return config;
}
