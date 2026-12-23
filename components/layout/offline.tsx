"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Saves all lessons for offline use, once the page itself has loaded. */
async function saveForOffline() {
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const link = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (link?.saveData) return; // They asked to save data, so we wait.
  (await navigator.serviceWorker.ready).active?.postMessage("refresh");
}

export function OfflineSupport() {
  const online = useOnline();
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || !online) return;
    const timer = setTimeout(() => saveForOffline().catch(() => {}), 2000);
    return () => clearTimeout(timer);
  }, [online]);
  if (online) return null;
  return (
    <p role="status" className="bg-guide-wash px-4 py-1.5 text-center text-sm">
      You are offline. Lessons, drills and your progress still work. Videos and the community need a connection.
    </p>
  );
}

export function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}
