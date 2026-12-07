"use client";

import { ViewTransition, useSyncExternalStore, type ReactNode } from "react";
import { PAGE_TRANSITION } from "@/i18n/navigation";

const subscribe = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const isVisible = () => document.visibilityState === "visible";
// The server render never animates anything, so "visible" is a safe initial value.
const isVisibleOnServer = () => true;

/**
 * Page transition on client navigation only: <Link> tags it with PAGE_TRANSITION (View Transitions API, see
 * globals.css). While the tab is hidden the class is "none", so React does not start a view transition at all.
 * A navigation that finishes in a background tab (a slow load, a long dev compile) would otherwise start one
 * that Chrome aborts ("Transition was aborted because of invalid state. Document hidden"), and React lets that
 * rejection go unhandled. Nobody can see an animation in a hidden tab, so nothing is lost.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const visible = useSyncExternalStore(subscribe, isVisible, isVisibleOnServer);
  return (
    <ViewTransition default="none" update={{ [PAGE_TRANSITION]: visible ? "page" : "none", default: "none" }}>
      {children}
    </ViewTransition>
  );
}
