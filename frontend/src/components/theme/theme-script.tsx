"use client";

import { useLayoutEffect } from "react";

/**
 * Runs before first paint so the page never flashes the wrong theme.
 * Reads the saved choice ("light" | "dark" | "system") from localStorage; default is "system".
 *
 * React warns about (and never runs) a script it renders on the client. The server HTML carries it
 * as a normal script, which the browser runs while parsing; on the client the same element is
 * marked as a data block so React treats it as inert and the warning goes away.
 *
 * A page drawn only in the browser (a 404 is) never runs the server script, so the same code also
 * runs once when the component mounts; on other pages it sets what is already set.
 */
export const THEME_STORAGE_KEY = "uswat-theme";

const script = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||((t===null||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

/** The inline script above, for the browser. */
function applySavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const dark = saved === "dark" || ((saved === null || saved === "system") && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch {
    // Storage blocked: keep the light theme.
  }
}

export function ThemeScript() {
  useLayoutEffect(applySavedTheme, []);
  return (
    <script
      suppressHydrationWarning
      type={typeof window === "undefined" ? undefined : "application/json"}
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
