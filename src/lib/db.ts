import type { Entry } from './types';

const DB_NAME = 'pdtr';
const DB_VERSION = 1;
const STORE = 'entries';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      store.createIndex('ts', 'ts');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

/** Run fn inside a transaction and resolve once the transaction has committed. */
async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req ? req.result : (undefined as T));
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function addEntry(entry: Omit<Entry, 'id'>): Promise<number> {
  return (await tx('readwrite', (s) => s.add(entry))) as number;
}

export async function addEntries(entries: Omit<Entry, 'id'>[]): Promise<void> {
  await tx('readwrite', (s) => {
    for (const e of entries) s.add(e);
  });
}

export async function deleteEntry(id: number): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

/** All entries, oldest first. */
export async function allEntries(): Promise<Entry[]> {
  return tx('readonly', (s) => s.index('ts').getAll() as IDBRequest<Entry[]>);
}

/** Entries with ts >= since (ISO string), oldest first. */
export async function entriesSince(since: string): Promise<Entry[]> {
  return tx('readonly', (s) => s.index('ts').getAll(IDBKeyRange.lowerBound(since)) as IDBRequest<Entry[]>);
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
