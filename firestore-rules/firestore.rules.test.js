const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  serverTimestamp,
} = require('firebase/firestore');

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-financeflow-rules-test',
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '..', 'firestore.rules'), 'utf8'),
    },
  });
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('rules test harness smoke test', () => {
  test('unauthenticated read of a transactions doc is rejected', async () => {
    const anon = testEnv.unauthenticatedContext();
    await assertFails(getDoc(doc(anon.firestore(), 'transactions', 'any-id')));
  });
});

describe('connectionRequests update rule (SEC-01)', () => {
  const INVITE_ID = 'owner-uid_dep@example.com';

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'connectionRequests', INVITE_ID), {
        ownerId: 'owner-uid',
        dependentEmail: 'dep@example.com',
        status: 'pending',
        permissions: { dashboard: false, bills: false, portfolio: false, transactions: false },
      });
    });
  });

  test('owner can write permissions', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertSucceeds(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
      })
    );
  });

  test('owner cannot write status', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        status: 'accepted',
      })
    );
  });

  test('dependent can write status', async () => {
    const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
    await assertSucceeds(
      updateDoc(doc(dependent.firestore(), 'connectionRequests', INVITE_ID), {
        status: 'accepted',
      })
    );
  });

  test('dependent cannot write permissions', async () => {
    const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
    await assertFails(
      updateDoc(doc(dependent.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
      })
    );
  });

  test('owner cannot write an unrelated field (ownerId)', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        ownerId: 'someone-else',
      })
    );
  });

  test('dependent cannot write an unrelated field (ownerId)', async () => {
    const dependent = testEnv.authenticatedContext('dep-uid', { email: 'dep@example.com' });
    await assertFails(
      updateDoc(doc(dependent.firestore(), 'connectionRequests', INVITE_ID), {
        ownerId: 'someone-else',
      })
    );
  });

  test('owner writing permissions with an extra/unexpected key is rejected', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true, vault: true },
      })
    );
  });

  test('stranger cannot update the document at all', async () => {
    const stranger = testEnv.authenticatedContext('stranger-uid');
    await assertFails(
      updateDoc(doc(stranger.firestore(), 'connectionRequests', INVITE_ID), {
        status: 'accepted',
      })
    );
  });

  test('owner cannot bypass permissions shape validation via dot-notation nested write', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(
      updateDoc(doc(owner.firestore(), 'connectionRequests', INVITE_ID), {
        'permissions.vault': true,
      })
    );
  });
});
