"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "./theme-script";

/** Light is the default; dark only after the visitor chooses it. The OS setting is not followed. */
export type ThemePreference = "light" | "dark";

const EVENT = "uswat-theme-change";

function readPreference(): ThemePreference {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function apply(preference: ThemePreference): void {
  const dark = preference === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      apply(readPreference());
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

const readIsDark = () => document.documentElement.classList.contains("dark");

/**
 * Theme preference shared by every toggle on the page, plus whether dark is in effect right now.
 * Both are `null` on the server and during hydration.
 */
export function useTheme(): {
  preference: ThemePreference | null;
  isDark: boolean | null;
  setPreference: (next: ThemePreference) => void;
} {
  const preference = useSyncExternalStore<ThemePreference | null>(subscribe, readPreference, () => null);
  const isDark = useSyncExternalStore<boolean | null>(subscribe, readIsDark, () => null);

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked (private mode); the theme still applies for this page view.
    }
    apply(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { preference, isDark, setPreference };
}
