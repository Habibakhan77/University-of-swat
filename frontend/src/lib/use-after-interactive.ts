"use client";

import { useEffect, useState } from "react";

const INTERACTIONS = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;

interface Options {
  /** Wait for an idle moment at most this long once the page has loaded (ms). */
  idleTimeout?: number;
  /**
   * Instead of the first idle moment: the visitor's first interaction (pointer, key, touch, wheel, scroll), or this
   * many ms after the page has loaded, whichever comes first. For widgets nobody needs in the first seconds, so
   * their work never lands while a slow phone is still busy with the page.
   */
  interactionOrDelay?: number;
}

/**
 * True once the page has finished loading and the browser has had an idle moment (or, with interactionOrDelay,
 * once the visitor interacts or the delay has passed). For widgets that nobody needs during the first paint (the
 * assistant button, the welcome popup): their code is fetched only after the page is interactive, so it never
 * competes with it.
 */
export function useAfterInteractive({ idleTimeout = 3000, interactionOrDelay }: Options = {}): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const markReady = () => setReady(true);
    const schedule = () => {
      if (interactionOrDelay !== undefined) timer = setTimeout(markReady, interactionOrDelay);
      // Safari has no requestIdleCallback.
      else if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(markReady, { timeout: idleTimeout });
      else timer = setTimeout(markReady, 200);
    };
    if (interactionOrDelay !== undefined) {
      for (const type of INTERACTIONS) window.addEventListener(type, markReady, { once: true, passive: true });
    }
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      for (const type of INTERACTIONS) window.removeEventListener(type, markReady);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [idleTimeout, interactionOrDelay]);

  return ready;
}
