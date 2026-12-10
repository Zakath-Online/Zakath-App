// @vitest-environment node
// Runs against the Firebase emulators: FIREBASE_EMULATORS=1 with Auth on 9099 and Firestore
// on 8080 (`pnpm emulators` in Zakath-Firebase).
import { beforeAll, describe, expect, it } from 'vitest';
import { createFirestore, FirestoreError } from '@/firebase/firestore';
import { createIdentity, isSessionValid } from '@/firebase/identity';

const config = {
  projectId: 'demo-zakath',
  apiKey: 'demo-key',
  firestoreEmulatorHost: '127.0.0.1:8080',
  authEmulatorHost: '127.0.0.1:9099',
};
const firestore = createFirestore(config);
const identity = createIdentity(config);

beforeAll(async () => {
  await fetch(
    'http://127.0.0.1:8080/emulator/v1/projects/demo-zakath/databases/(default)/documents',
    {
      method: 'DELETE',
    },
  );
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-zakath/accounts', {
    method: 'DELETE',
  });
});

describe('Firebase Authentication over REST', () => {
  it('signs up, verifies, signs in and manages sessions', async () => {
    const email = `t${Date.now()}@example.com`;
    const { idToken, localId } = await identity.signUp(email, 'a long password', 'Aisha');
    await identity.sendVerificationEmail(idToken);

    let account = await identity.getAccount(localId);
    expect(account).toMatchObject({ email, emailVerified: false, displayName: 'Aisha' });

    // The emulator exposes the verification link instead of emailing it.
    const codes = (await (
      await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-zakath/oobCodes')
    ).json()) as { oobCodes: { email: string; oobLink: string }[] };
    const link = codes.oobCodes.find((c) => c.email === email)!.oobLink;
    await fetch(link);
    account = await identity.getAccount(localId);
    expect(account?.emailVerified).toBe(true);
    expect(account?.providers).toEqual(['password']);

    const signIn = await identity.signInWithPassword(email, 'a long password');
    const cookie = await identity.createSessionCookie(signIn.idToken);
    const claims = await identity.verifySessionCookie(cookie);
    expect(claims?.uid).toBe(localId);
    expect(isSessionValid(claims!, account)).toBe(true);

    expect(await identity.findAccountByEmail(email)).toMatchObject({ uid: localId });

    await identity.setDisabled(localId, true);
    expect((await identity.getAccount(localId))?.disabled).toBe(true);
    await identity.setDisabled(localId, false);

    await new Promise((r) => setTimeout(r, 1100));
    await identity.revokeSessions(localId);
    expect(isSessionValid(claims!, await identity.getAccount(localId))).toBe(false);

    await identity.deleteAccount(localId);
    expect(await identity.getAccount(localId)).toBeNull();
  });

  it('rejects a wrong password with a code', async () => {
    await expect(identity.signInWithPassword('nobody@example.com', 'x')).rejects.toMatchObject({
      code: expect.stringMatching(/EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS/),
    });
  });
});

describe('Firestore over REST', () => {
  it('creates, reads, updates, queries and deletes trees', async () => {
    const when = new Date('2026-12-11T10:00:00.000Z');
    await firestore.commit([
      firestore.create('users/u1', { remindersEnabled: true, hawlMonth: 9, hawlDay: 1 }),
      firestore.create('users/u1/holdings/h1', {
        category: 'cash',
        payload: 'v1.x',
        createdAt: when,
        archivedAt: null,
      }),
      firestore.create('users/u1/years/1448', { hijriYear: 1448 }),
      firestore.create('users/u1/years/1448/payments/p1', { paidOn: '2026-12-01' }),
      firestore.create('users/u2', { remindersEnabled: false, hawlMonth: 1, hawlDay: 1 }),
    ]);

    expect((await firestore.get('users/u1/holdings/h1'))?.data).toEqual({
      category: 'cash',
      payload: 'v1.x',
      createdAt: when,
      archivedAt: null,
    });
    expect(await firestore.get('users/u1/holdings/missing')).toBeNull();

    await expect(
      firestore.commit([firestore.create('users/u1/holdings/h1', { category: 'gold' })]),
    ).rejects.toBeInstanceOf(FirestoreError);

    await firestore.commit([firestore.update('users/u1/holdings/h1', { archivedAt: when })]);
    expect((await firestore.get('users/u1/holdings/h1'))?.data).toMatchObject({
      category: 'cash',
      archivedAt: when,
    });

    const enabled = await firestore.query('', 'users', {
      where: [['remindersEnabled', '==', true]],
    });
    expect(enabled.map((d) => d.id)).toEqual(['u1']);

    expect((await firestore.list('users/u1/holdings')).map((d) => d.path)).toEqual([
      'users/u1/holdings/h1',
    ]);

    await firestore.removeTree('users/u1');
    expect(await firestore.get('users/u1')).toBeNull();
    expect(await firestore.get('users/u1/years/1448/payments/p1')).toBeNull();
    expect(await firestore.get('users/u2')).not.toBeNull();
  });
});
