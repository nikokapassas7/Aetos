"use client";

import { useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { themeStorageKey as storageKey } from "./theme-script";
import { Swap } from "./ui/swap";

type Theme = "light" | "dark";
const themeEvent = "aetos-theme-change";

function applyTheme(theme: Theme) {
  document.documentElement.classList.remove("light", "dark");
  document.documentElement.classList.add(theme);
}

function subscribeTheme(onChange: () => void) {
  // Another tab changed the preference: apply it here too.
  function handleStorage(event: StorageEvent) {
    if (event.key !== storageKey) return;
    applyTheme(getTheme());
    onChange();
  }
  window.addEventListener("storage", handleStorage);
  window.addEventListener(themeEvent, onChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(themeEvent, onChange);
  };
}

function getTheme(): Theme {
  try {
    return window.localStorage.getItem(storageKey) === "dark"
      ? "dark"
      : "light";
  } catch {
    return document.documentElement.classList.contains("dark")
      ? "dark"
      : "light";
  }
}

function getServerTheme(): Theme {
  return "light";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  // Only a click animates the icon, not the first paint after hydration.
  const [clicked, setClicked] = useState(false);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setClicked(true);
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(storageKey, nextTheme);
    } catch {
      // The preference can't be saved (private mode); it still applies now.
    }
    window.dispatchEvent(new Event(themeEvent));
  }

  const nextTheme = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? Moon : Sun;

  return (
    <button
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card/80 text-foreground shadow-sm transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      onClick={toggleTheme}
      title={`Switch to ${nextTheme} mode`}
      type="button"
    >
      <Swap swapKey={clicked ? theme : "initial"}>
        <Icon aria-hidden="true" className="size-4" />
      </Swap>
    </button>
  );
}
