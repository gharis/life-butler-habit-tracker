import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS_MAP, MIGRATIONS } from './migrations';

type StorageBackend = 'opfs-sahpool' | 'opfs' | 'indexeddb-fallback';

interface WorkerRequest {
  id: number;
  action: 'init' | 'exec' | 'transaction' | 'exportDb' | 'importDb';
  sql?: string;
  bind?: unknown[];
  statements?: Array<{ sql: string; bind?: unknown[] }>;
  bytes?: ArrayBuffer;
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

const DB_FILENAME = '/life_butler_habits.sqlite3';
const IDB_NAME = 'life_butler_sqlite_fallback';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'main_db';

let sqlite3: any = null;
let db: any = null;
let poolUtil: any = null;
let backend: StorageBackend = 'indexeddb-fallback';

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains(IDB_STORE)) {
        idb.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIDBSnapshot(): Promise<Uint8Array | null> {
  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    req.onsuccess = () => {
      const val = req.result;
      resolve(val ? new Uint8Array(val) : null);
    };
    req.onerror = () => reject(req.error);
  });
}

async function writeIDBSnapshot(bytes: Uint8Array): Promise<void> {
  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function normalizeSQLiteHeader(bytes: Uint8Array): Uint8Array {
  const copy = new Uint8Array(bytes);
  if (copy.length >= 20 && (copy[18] === 2 || copy[19] === 2)) {
    copy[18] = 1;
    copy[19] = 1;
  }
  return copy;
}

function hydrateMemoryDb(bytes: Uint8Array): any {
  const normalized = normalizeSQLiteHeader(bytes);
  const memDb = new sqlite3.oo1.DB(':memory:', 'ct');
  const ptr = sqlite3.wasm.allocFromTypedArray(normalized);
  const flags =
    sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE |
    sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE;
  const rc = sqlite3.capi.sqlite3_deserialize(
    memDb.pointer,
    'main',
    ptr,
    normalized.byteLength,
    normalized.byteLength,
    flags
  );
  memDb.checkRc(rc);
  return memDb;
}

async function persistIfFallback(): Promise<void> {
  if (backend === 'indexeddb-fallback' && db) {
    const exported: Uint8Array = sqlite3.capi.sqlite3_js_db_export(db);
    await writeIDBSnapshot(exported);
  }
}

function runMigrationsAndSeed(): void {
  db.exec('PRAGMA foreign_keys = ON;');
  const rows: Array<{ user_version: number }> = [];
  db.exec({
    sql: 'PRAGMA user_version;',
    rowMode: 'object',
    callback: (r: { user_version: number }) => rows.push(r),
  });
  const currentVersion = rows[0]?.user_version ?? 0;

  for (const migration of MIGRATIONS) {
    if (migration.version > currentVersion) {
      db.transaction(() => {
        for (const stmt of migration.statements) {
          db.exec(stmt);
        }
        db.exec(`PRAGMA user_version = ${migration.version};`);
      });
    }
  }

  const catCountRows: Array<{ cnt: number }> = [];
  db.exec({
    sql: 'SELECT COUNT(*) AS cnt FROM categories;',
    rowMode: 'object',
    callback: (r: { cnt: number }) => catCountRows.push(r),
  });

  const nowIso = new Date().toISOString();
  if ((catCountRows[0]?.cnt ?? 0) === 0) {
    db.transaction(() => {
      for (const cat of DEFAULT_CATEGORIES) {
        db.exec({
          sql: 'INSERT OR IGNORE INTO categories (name, icon, created_at) VALUES (?, ?, ?);',
          bind: [cat.name, cat.icon, nowIso],
        });
      }
    });
  }

  db.transaction(() => {
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS_MAP)) {
      db.exec({
        sql: 'INSERT OR IGNORE INTO app_settings (setting_key, setting_value) VALUES (?, ?);',
        bind: [k, v],
      });
    }
  });
}

async function initDatabase(): Promise<{ backend: StorageBackend; sqliteVersion: string }> {
  sqlite3 = await (sqlite3InitModule as any)();

  try {
    if (typeof sqlite3.installOpfsSAHPoolVfs === 'function') {
      poolUtil = await sqlite3.installOpfsSAHPoolVfs({
        name: 'opfs-sahpool',
        directory: '/life-butler-db',
        initialCapacity: 6,
      });
      db = new poolUtil.OpfsSAHPoolDb(DB_FILENAME);
      backend = 'opfs-sahpool';
    }
  } catch (err) {
    console.warn('opfs-sahpool unavailable, trying standard OPFS:', err);
  }

  if (!db && 'opfs' in sqlite3) {
    try {
      db = new sqlite3.oo1.OpfsDb(DB_FILENAME, 'ct');
      backend = 'opfs';
    } catch (err) {
      console.warn('Standard OPFS unavailable, falling back to IndexedDB:', err);
    }
  }

  if (!db) {
    backend = 'indexeddb-fallback';
    const existing = await readIDBSnapshot();
    if (existing && existing.byteLength > 0) {
      db = hydrateMemoryDb(existing);
    } else {
      db = new sqlite3.oo1.DB(':memory:', 'ct');
    }
  }

  runMigrationsAndSeed();
  await persistIfFallback();

  return {
    backend,
    sqliteVersion: sqlite3.version?.libVersion ?? '3.x',
  };
}

function isMutatingSql(sql: string): boolean {
  return /^\s*(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|PRAGMA)/i.test(sql);
}

workerScope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, action, sql, bind, statements, bytes } = event.data;

  try {
    if (action === 'init') {
      const info = await initDatabase();
      workerScope.postMessage({ id, ok: true, result: info });
      return;
    }

    if (!db) {
      throw new Error('SQLite database is not initialized.');
    }

    if (action === 'exec') {
      const rows: any[] = [];
      db.exec({
        sql: sql!,
        bind: bind ?? [],
        rowMode: 'object',
        callback: (row: any) => rows.push(row),
      });
      if (isMutatingSql(sql!)) {
        await persistIfFallback();
      }
      workerScope.postMessage({ id, ok: true, result: rows });
      return;
    }

    if (action === 'transaction') {
      const allRows: any[][] = [];
      db.transaction(() => {
        for (const st of statements ?? []) {
          const rows: any[] = [];
          db.exec({
            sql: st.sql,
            bind: st.bind ?? [],
            rowMode: 'object',
            callback: (row: any) => rows.push(row),
          });
          allRows.push(rows);
        }
      });
      await persistIfFallback();
      workerScope.postMessage({ id, ok: true, result: allRows });
      return;
    }

    if (action === 'exportDb') {
      const exported: Uint8Array = sqlite3.capi.sqlite3_js_db_export(db);
      const buffer = exported.buffer.slice(
        exported.byteOffset,
        exported.byteOffset + exported.byteLength
      );
      workerScope.postMessage({ id, ok: true, result: buffer }, [buffer]);
      return;
    }

    if (action === 'importDb') {
      if (!bytes) throw new Error('No database bytes provided.');
      const incoming = new Uint8Array(bytes);
      const magic = new TextDecoder().decode(incoming.slice(0, 15));
      if (magic !== 'SQLite format 3') {
        throw new Error('Invalid SQLite .db file format.');
      }
      const normalized = normalizeSQLiteHeader(incoming);

      const testDb = hydrateMemoryDb(normalized);
      const tableRows: Array<{ name: string }> = [];
      testDb.exec({
        sql: "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('habits', 'categories');",
        rowMode: 'object',
        callback: (r: { name: string }) => tableRows.push(r),
      });
      testDb.close();
      if (tableRows.length < 2) {
        throw new Error('This SQLite file does not contain Life Butler habit tables.');
      }

      db.close();
      db = null;

      if (backend === 'opfs-sahpool' && poolUtil) {
        await poolUtil.importDb(DB_FILENAME, normalized);
        db = new poolUtil.OpfsSAHPoolDb(DB_FILENAME);
      } else if (backend === 'opfs') {
        await sqlite3.oo1.OpfsDb.importDb(DB_FILENAME, normalized);
        db = new sqlite3.oo1.OpfsDb(DB_FILENAME, 'ct');
      } else {
        db = hydrateMemoryDb(normalized);
        await persistIfFallback();
      }

      runMigrationsAndSeed();
      await persistIfFallback();
      workerScope.postMessage({ id, ok: true, result: true });
      return;
    }
  } catch (err: any) {
    workerScope.postMessage({
      id,
      ok: false,
      error: err?.message || String(err),
    });
  }
};