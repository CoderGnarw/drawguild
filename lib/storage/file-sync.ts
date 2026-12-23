import type { SyncAdapter } from "./types";

/** Moves progress between devices as a file. No account, no server. */
export const fileSync: SyncAdapter = {
  id: "file",
  label: "Backup file",
  async push(snapshot) {
    const url = URL.createObjectURL(new Blob([snapshot], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `drawguild-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  pull() {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/json,.json";
      input.onchange = async () => resolve((await input.files?.[0]?.text()) ?? null);
      input.oncancel = () => resolve(null);
      input.click();
    });
  },
};
