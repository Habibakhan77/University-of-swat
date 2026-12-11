"use client";

import { useEffect, useState } from "react";

/**
 * True once the page has finished loading and the browser has had an idle moment (or after `timeout` ms of
 * busy main thread). For widgets that nobody needs during the first paint (the assistant button, the welcome
 * popup): their code is fetched only after the page is interactive, so it never competes with it.
 */
export function useAfterInteractive(timeout = 3000): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const markReady = () => setReady(true);
    const schedule = () => {
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(markReady, { timeout });
      else timer = setTimeout(markReady, 200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [timeout]);

  return ready;
}
