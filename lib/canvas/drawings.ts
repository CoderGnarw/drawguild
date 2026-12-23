import { indexedBlobs } from "@/lib/storage/browser";
import type { SavedDrawing } from "./engine";

const PREFIX = "drawing:";

export const saveDrawing = (d: SavedDrawing) => indexedBlobs.set(PREFIX + d.id, d);
export const getDrawing = (id: string) => indexedBlobs.get<SavedDrawing>(PREFIX + id);
export const deleteDrawing = (id: string) => indexedBlobs.remove(PREFIX + id);
export const listDrawings = async () =>
  (await indexedBlobs.entries<SavedDrawing>(PREFIX)).map(([, d]) => d).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** One unsaved sheet is kept, so that closing the page never costs a drawing. */
const DRAFT = "draft:practice";
export const saveDraft = (d: SavedDrawing) => indexedBlobs.set(DRAFT, d);
export const getDraft = () => indexedBlobs.get<SavedDrawing>(DRAFT);
export const deleteDraft = () => indexedBlobs.remove(DRAFT);

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
