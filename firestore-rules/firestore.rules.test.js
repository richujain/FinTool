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

describe('baseline isOwner/isFamilyMember sanity — transactions collection', () => {
  const TXN_ID = 'txn-1';

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'connectionRequests', 'owner-uid_family@example.com'), {
        ownerId: 'owner-uid',
        dependentEmail: 'family@example.com',
        status: 'accepted',
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
      });
      await setDoc(doc(ctx.firestore(), 'transactions', TXN_ID), {
        uid: 'owner-uid',
        amount: 100,
        description: 'seed',
      });
    });
  });

  test('owner can create, read, update, and delete their own transaction', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertSucceeds(
      addDoc(collection(owner.firestore(), 'transactions'), {
        uid: 'owner-uid',
        amount: 50,
        description: 'new txn',
      })
    );
    await assertSucceeds(getDoc(doc(owner.firestore(), 'transactions', TXN_ID)));
    await assertSucceeds(updateDoc(doc(owner.firestore(), 'transactions', TXN_ID), { amount: 200 }));
    await assertSucceeds(deleteDoc(doc(owner.firestore(), 'transactions', TXN_ID)));
  });

  test('family member can read the owner transaction (read-only grant)', async () => {
    const family = testEnv.authenticatedContext('family-uid', { email: 'family@example.com' });
    await assertSucceeds(getDoc(doc(family.firestore(), 'transactions', TXN_ID)));
  });

  test('family member cannot create, update, or delete a transaction', async () => {
    const family = testEnv.authenticatedContext('family-uid', { email: 'family@example.com' });
    await assertFails(
      addDoc(collection(family.firestore(), 'transactions'), {
        uid: 'owner-uid',
        amount: 50,
        description: 'attempted create',
      })
    );
    await assertFails(updateDoc(doc(family.firestore(), 'transactions', TXN_ID), { amount: 999 }));
    await assertFails(deleteDoc(doc(family.firestore(), 'transactions', TXN_ID)));
  });

  test('stranger is denied read and all write operations', async () => {
    const stranger = testEnv.authenticatedContext('stranger-uid');
    await assertFails(getDoc(doc(stranger.firestore(), 'transactions', TXN_ID)));
    await assertFails(
      addDoc(collection(stranger.firestore(), 'transactions'), {
        uid: 'owner-uid',
        amount: 50,
        description: 'attempted create',
      })
    );
    await assertFails(updateDoc(doc(stranger.firestore(), 'transactions', TXN_ID), { amount: 999 }));
    await assertFails(deleteDoc(doc(stranger.firestore(), 'transactions', TXN_ID)));
  });
});

describe('accessLogs create rule (SEC-02)', () => {
  const LOG_ID = 'existing-log-1';

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'connectionRequests', 'owner-uid_family@example.com'), {
        ownerId: 'owner-uid',
        dependentEmail: 'family@example.com',
        status: 'accepted',
        permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
      });
      await setDoc(doc(ctx.firestore(), 'accessLogs', LOG_ID), {
        ownerUid: 'owner-uid',
        dependentEmail: 'family@example.com',
        timestamp: new Date(),
      });
    });
  });

  test('family member creates an accessLogs doc with exactly the production shape', async () => {
    const family = testEnv.authenticatedContext('family-uid', { email: 'family@example.com' });
    await assertSucceeds(
      addDoc(collection(family.firestore(), 'accessLogs'), {
        ownerUid: 'owner-uid',
        dependentEmail: 'family@example.com',
        timestamp: serverTimestamp(),
      })
    );
  });

  test('family member creating an accessLogs doc with an extra/unexpected field is rejected', async () => {
    const family = testEnv.authenticatedContext('family-uid', { email: 'family@example.com' });
    await assertFails(
      addDoc(collection(family.firestore(), 'accessLogs'), {
        ownerUid: 'owner-uid',
        dependentEmail: 'family@example.com',
        timestamp: serverTimestamp(),
        extraField: 'malicious',
      })
    );
  });

  test('non-family-member cannot create an accessLogs doc even with a valid shape', async () => {
    const stranger = testEnv.authenticatedContext('stranger-uid', { email: 'stranger@example.com' });
    await assertFails(
      addDoc(collection(stranger.firestore(), 'accessLogs'), {
        ownerUid: 'owner-uid',
        dependentEmail: 'stranger@example.com',
        timestamp: serverTimestamp(),
      })
    );
  });

  test('accessLogs docs cannot be updated or deleted by anyone', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertFails(updateDoc(doc(owner.firestore(), 'accessLogs', LOG_ID), { dependentEmail: 'changed@example.com' }));
    await assertFails(deleteDoc(doc(owner.firestore(), 'accessLogs', LOG_ID)));
  });

  test('owner can read their own accessLogs doc', async () => {
    const owner = testEnv.authenticatedContext('owner-uid');
    await assertSucceeds(getDoc(doc(owner.firestore(), 'accessLogs', LOG_ID)));
  });
});
