import type { StorageInfo } from '../types/habit';

interface PendingCall {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
}

class SqliteDbClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingCall>();
  private initPromise: Promise<StorageInfo> | null = null;

  public init(): Promise<StorageInfo> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<StorageInfo>((resolve, reject) => {
      this.worker = new Worker(new URL('./sqlite.worker.ts', import.meta.url), {
        type: 'module',
      });

      this.worker.onmessage = (event: MessageEvent) => {
        const { id, ok, result, error } = event.data;
        const call = this.pending.get(id);
        if (!call) return;
        this.pending.delete(id);
        if (ok) call.resolve(result);
        else call.reject(new Error(error || 'Database worker error'));
      };

      this.worker.onerror = (err) => {
        reject(new Error(err.message || 'SQLite Web Worker crashed'));
      };

      this.call('init').then(resolve).catch(reject);
    });

    return this.initPromise;
  }

  private call<T = any>(
    action: 'init' | 'exec' | 'transaction' | 'exportDb' | 'importDb',
    payload: Record<string, any> = {},
    transfer: Transferable[] = []
  ): Promise<T> {
    if (!this.worker) {
      return Promise.reject(new Error('SQLite worker not started.'));
    }
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ id, action, ...payload }, transfer);
    });
  }

  public async exec<T = any>(sql: string, bind: unknown[] = []): Promise<T[]> {
    await this.init();
    return this.call<T[]>('exec', { sql, bind });
  }

  public async transaction(statements: Array<{ sql: string; bind?: unknown[] }>): Promise<any[][]> {
    await this.init();
    return this.call<any[][]>('transaction', { statements });
  }

  public async exportDb(): Promise<Uint8Array> {
    await this.init();
    const buffer = await this.call<ArrayBuffer>('exportDb');
    return new Uint8Array(buffer);
  }

  public async importDb(bytes: Uint8Array): Promise<void> {
    await this.init();
    const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    await this.call('importDb', { bytes: copy }, [copy]);
  }
}

export const dbClient = new SqliteDbClient();