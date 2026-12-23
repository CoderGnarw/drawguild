/**
 * Storage is behind two small interfaces so the app never talks to
 * localStorage or IndexedDB directly. A native wrapper or a cloud backend only
 * has to implement these.
 */

/** Small JSON documents: progress, settings, drafts. */
export interface DocumentStore {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
  /** Called when another tab changes a key. Returns an unsubscribe function. */
  onExternalChange(listener: (key: string) => void): () => void;
}

/** Big things: homework photos and drawings. */
export interface BlobStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  entries<T>(prefix: string): Promise<[string, T][]>;
  clear(): Promise<void>;
}

/**
 * Copies progress somewhere else and back. v1 ships a file-based adapter.
 * Phase 2 adds an account-based one without touching the rest of the app.
 */
export interface SyncAdapter {
  id: string;
  label: string;
  push(snapshot: string): Promise<void>;
  pull(): Promise<string | null>;
}
