const DB_NAME = 'readora_offline_v1';
const DB_VERSION = 1;
const STORE_OPERATIONS = 'operations';
const STORE_SNAPSHOTS = 'snapshots';

const AUTH_HINT_META_USER_ID = '__meta__';
const AUTH_HINT_KIND = 'auth_hint';
const TIMER_BROADCAST_STORAGE_KEY = 'readora_timer_sync';

const memoryOperations = new Map();
const memorySnapshots = new Map();
let memoryAuthHint = null;

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openOfflineDb() {
  if (!hasIndexedDb()) return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_OPERATIONS)) {
        const opsStore = db.createObjectStore(STORE_OPERATIONS, { keyPath: 'opId' });
        opsStore.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const snapStore = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
        snapStore.createIndex('userId', 'userId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(storeName, mode, callback) {
  const db = await openOfflineDb();
  if (!db) return callback(null);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let resultValue;

    try {
      const maybeReq = callback(store, (val) => {
        resultValue = val;
      });
      if (maybeReq && typeof maybeReq.onsuccess === 'object') {
        maybeReq.onsuccess = () => {
          resultValue = maybeReq.result;
        };
      }
    } catch (err) {
      db.close();
      reject(err);
      return;
    }

    tx.oncomplete = () => {
      db.close();
      resolve(resultValue);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export function createOperationId(prefix = 'op') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Store ONLY non-secret public identity hints in memory + IndexedDB (never localStorage/tokens).
 */
export function setLastOfflineAuthHint(user) {
  if (!user?.id) return;
  const safeHint = {
    id: String(user.id),
    username: String(user.username || ''),
    role: user.role === 'admin' ? 'admin' : 'user',
  };
  memoryAuthHint = safeHint;
  saveUserSnapshot(AUTH_HINT_META_USER_ID, AUTH_HINT_KIND, safeHint).catch(() => {});
}

export function getLastOfflineAuthHint() {
  return memoryAuthHint;
}

export async function loadLastOfflineAuthHint() {
  if (memoryAuthHint?.id) return memoryAuthHint;
  try {
    const stored = await getUserSnapshot(AUTH_HINT_META_USER_ID, AUTH_HINT_KIND);
    if (!stored?.id) return null;
    memoryAuthHint = {
      id: String(stored.id),
      username: String(stored.username || ''),
      role: stored.role === 'admin' ? 'admin' : 'user',
    };
    return memoryAuthHint;
  } catch {
    return null;
  }
}

export async function clearLastOfflineAuthHint() {
  memoryAuthHint = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(TIMER_BROADCAST_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
  }
  await removeUserSnapshot(AUTH_HINT_META_USER_ID, AUTH_HINT_KIND).catch(() => {});
}

export async function enqueueOperation(operation) {
  if (!operation?.opId || !operation?.userId) {
    throw new Error('Operation requires stable opId and partitioned userId.');
  }

  const now = new Date().toISOString();
  const record = {
    status: 'pending',
    retryCount: 0,
    lastError: null,
    errorCode: null,
    createdAt: now,
    ...operation,
    idempotencyKey: operation.idempotencyKey || operation.opId,
    updatedAt: now,
  };

  if (!hasIndexedDb()) {
    memoryOperations.set(record.opId, record);
    return record;
  }

  await withStore(STORE_OPERATIONS, 'readwrite', (store) => store.put(record));
  return record;
}

export async function updateOperation(opId, userId, updater) {
  if (!opId || !userId) return null;

  if (!hasIndexedDb()) {
    const existing = memoryOperations.get(opId);
    if (!existing || String(existing.userId) !== String(userId)) return null;
    const patch = typeof updater === 'function' ? updater(existing) : updater;
    const next = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    memoryOperations.set(opId, next);
    return next;
  }

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_OPERATIONS, 'readwrite');
    const store = tx.objectStore(STORE_OPERATIONS);
    const req = store.get(opId);
    let updated = null;
    req.onsuccess = () => {
      const existing = req.result;
      if (!existing || String(existing.userId) !== String(userId)) {
        return;
      }
      const patch = typeof updater === 'function' ? updater(existing) : updater;
      updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      store.put(updated);
    };
    tx.oncomplete = () => {
      db.close();
      resolve(updated);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function removeOperation(opId, userId) {
  if (!opId || !userId) return;

  if (!hasIndexedDb()) {
    const existing = memoryOperations.get(opId);
    if (existing && String(existing.userId) === String(userId)) {
      memoryOperations.delete(opId);
    }
    return;
  }

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_OPERATIONS, 'readwrite');
    const store = tx.objectStore(STORE_OPERATIONS);
    const req = store.get(opId);
    req.onsuccess = () => {
      const existing = req.result;
      if (existing && String(existing.userId) === String(userId)) {
        store.delete(opId);
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function listUserOperations(userId) {
  if (!userId) return [];

  if (!hasIndexedDb()) {
    return Array.from(memoryOperations.values())
      .filter((op) => String(op.userId) === String(userId))
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_OPERATIONS, 'readonly');
    const store = tx.objectStore(STORE_OPERATIONS);
    const index = store.index('userId');
    const req = index.getAll(String(userId));
    req.onsuccess = () => {
      const rows = (req.result || []).sort(
        (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
      );
      resolve(rows);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.oncomplete = () => db.close();
  });
}

export async function saveUserSnapshot(userId, kind, data) {
  if (!userId || !kind) return null;
  const key = `${String(userId)}:${kind}`;
  const record = {
    key,
    userId: String(userId),
    kind,
    data,
    updatedAt: new Date().toISOString(),
  };

  if (!hasIndexedDb()) {
    memorySnapshots.set(key, record);
    return record;
  }

  await withStore(STORE_SNAPSHOTS, 'readwrite', (store) => store.put(record));
  return record;
}

export async function getUserSnapshot(userId, kind) {
  if (!userId || !kind) return null;
  const key = `${String(userId)}:${kind}`;

  if (!hasIndexedDb()) {
    return memorySnapshots.get(key)?.data ?? null;
  }

  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
    const req = tx.objectStore(STORE_SNAPSHOTS).get(key);
    req.onsuccess = () => resolve(req.result?.data ?? null);
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.oncomplete = () => db.close();
  });
}

export async function removeUserSnapshot(userId, kind) {
  if (!userId || !kind) return;
  const key = `${String(userId)}:${kind}`;

  if (!hasIndexedDb()) {
    memorySnapshots.delete(key);
    return;
  }

  await withStore(STORE_SNAPSHOTS, 'readwrite', (store) => store.delete(key));
}

async function deleteUserRowsFromStore(db, storeName, userId) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    if (!userId) {
      store.clear();
    } else {
      const index = store.index('userId');
      const req = index.getAllKeys(String(userId));
      req.onsuccess = () => {
        for (const k of req.result || []) {
          store.delete(k);
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Purge partitioned IndexedDB operations/snapshots and auth hint on logout.
 */
export async function clearUserOfflineData(userId = null) {
  await clearLastOfflineAuthHint();

  if (!userId) {
    memoryOperations.clear();
    memorySnapshots.clear();
  } else {
    const uid = String(userId);
    for (const [k, v] of memoryOperations.entries()) {
      if (String(v.userId) === uid) memoryOperations.delete(k);
    }
    for (const [k, v] of memorySnapshots.entries()) {
      if (String(v.userId) === uid || String(v.userId) === AUTH_HINT_META_USER_ID) {
        memorySnapshots.delete(k);
      }
    }
  }

  if (!hasIndexedDb()) return;
  try {
    const db = await openOfflineDb();
    if (!db) return;
    await deleteUserRowsFromStore(db, STORE_OPERATIONS, userId);
    await deleteUserRowsFromStore(db, STORE_SNAPSHOTS, userId);
    if (userId) {
      await deleteUserRowsFromStore(db, STORE_SNAPSHOTS, AUTH_HINT_META_USER_ID);
    }
    db.close();
  } catch {
    // Best-effort cleanup
  }
}
