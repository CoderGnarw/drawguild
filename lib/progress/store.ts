"use client";

import { useSyncExternalStore } from "react";
import { indexedBlobs, localDocuments } from "@/lib/storage/browser";
import { emptyProgress, progressSchema, type ProgressState } from "./types";

const KEY = "drawguild:progress";
const CORRUPT_KEY = "drawguild:progress:unreadable";

let state: ProgressState = emptyProgress;
let loaded = false;
const listeners = new Set<() => void>();

function parse(raw: string | null): ProgressState | null {
  if (!raw) return null;
  try {
    const result = progressSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function load() {
  const raw = localDocuments.read(KEY);
  const parsed = parse(raw);
  // Never silently throw away somebody’s work: keep the unreadable copy.
  if (raw && !parsed) localDocuments.write(CORRUPT_KEY, raw);
  state = parsed ?? emptyProgress;
  loaded = true;
}

const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  if (!loaded) load();
  listeners.add(listener);
  const stop = listeners.size === 1 ? localDocuments.onExternalChange((key) => key === KEY && (load(), emit())) : undefined;
  if (stop) stopExternal = stop;
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stopExternal?.();
  };
}
let stopExternal: (() => void) | undefined;

const getSnapshot = () => {
  if (!loaded) load();
  return state;
};

export function updateProgress(change: (s: ProgressState) => ProgressState) {
  if (!loaded) load();
  const next = change(state);
  if (next === state) return;
  state = next;
  localDocuments.write(KEY, JSON.stringify(state));
  emit();
}

const noop = () => () => {};

/** `ready` is false on the server and during hydration, so nothing flickers. */
export function useProgress(): { progress: ProgressState; ready: boolean } {
  const progress = useSyncExternalStore(subscribe, getSnapshot, () => emptyProgress);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  return { progress, ready };
}

export const exportSnapshot = () => JSON.stringify(getSnapshot(), null, 2);

export function importSnapshot(raw: string): boolean {
  const parsed = parse(raw);
  if (!parsed) return false;
  updateProgress(() => parsed);
  return true;
}

export async function eraseEverything() {
  updateProgress(() => ({ ...emptyProgress }));
  localDocuments.remove(CORRUPT_KEY);
  await indexedBlobs.clear();
}
