import { clear, createStore, del, entries, get, set, type UseStore } from "idb-keyval";
import type { BlobStore, DocumentStore } from "./types";

export const localDocuments: DocumentStore = {
  read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // Storage can be blocked. The app still works for this visit.
    }
  },
  write(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* full or blocked: keep the in-memory copy */
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* nothing to remove */
    }
  },
  onExternalChange(listener) {
    const handler = (e: StorageEvent) => e.key && listener(e.key);
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  },
};

let store: UseStore | undefined;
const db = () => (store ??= createStore("drawguild", "files"));

export const indexedBlobs: BlobStore = {
  get: (key) => get(key, db()),
  set: (key, value) => set(key, value, db()),
  remove: (key) => del(key, db()),
  async entries<T>(prefix: string) {
    const all = await entries<string, T>(db());
    return all.filter(([k]) => k.startsWith(prefix));
  },
  clear: () => clear(db()),
};
