"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { updateSettings } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";

const nextTheme = { system: "light", light: "dark", dark: "system" } as const;
const themeName = { system: "Same as device", light: "Light", dark: "Dark" };

export function ThemeToggle() {
  const { progress, ready } = useProgress();
  const theme = progress.settings.theme;

  useEffect(() => {
    if (!ready) return;
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme, ready]);

  return (
    <button
      type="button"
      className="grid size-10 place-items-center rounded-sm hover:bg-guide-wash"
      onClick={() => updateProgress((s) => updateSettings(s, { theme: nextTheme[theme] }))}
      aria-label={`Colors: ${themeName[theme]}. Change to: ${themeName[nextTheme[theme]]}`}
      title={`Colors: ${themeName[theme]}`}
    >
      {theme === "system" ? (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
        </svg>
      ) : (
        <Icon name={theme === "dark" ? "moon" : "sun"} />
      )}
    </button>
  );
}
