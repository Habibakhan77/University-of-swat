"use client";

import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";

const HIDDEN: Keyframe = { opacity: 0, translate: "0 1.25rem" };
const SHOWN: Keyframe = { opacity: 1, translate: "0 0" };

/**
 * Drives the `.reveal` fade-and-rise for the whole page.
 *
 * Nothing is ever hidden and left waiting: every block stays fully visible until it is about to come
 * up from below the screen, and only then plays a short fade-in that always runs to the end. So a
 * block can never stay faded: not when the page is scrolled fast, opened at an anchor, printed or
 * captured as a full-page screenshot (also by tools that render the page beyond the window).
 *
 * - Blocks on screen when the page loads are left alone (no flash; first paint, LCP and CLS unaffected).
 * - A block already well into view when it is reported (a fast scroll) just stays visible: no flicker.
 * - When the window grows a lot at once (a full-page screenshot) or the page is printed, nothing new
 *   starts and running fades jump to their end.
 * - Without JavaScript, or with reduced motion, nothing ever moves or fades.
 *
 * It uses the Web Animations API rather than an attribute or class, so it never changes markup React
 * hydrates. Re-scans after client navigation and when streamed sections arrive.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof Element.prototype.animate !== "function") return;
    const easing = getComputedStyle(document.documentElement).getPropertyValue("--ease-out-expo").trim() || "ease-out";
    const running = new Set<Animation>();
    const seen = new WeakSet<Element>();
    let normalHeight = window.innerHeight;
    let frozen = false;

    const finishAll = () => {
      for (const anim of [...running]) anim.finish();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target;
          const first = !seen.has(el);
          seen.add(el);
          // On screen at load: left alone. Otherwise wait until it comes up from below.
          if (first && entry.isIntersecting) {
            observer.unobserve(el);
            continue;
          }
          if (!entry.isIntersecting) continue;
          observer.unobserve(el);
          const view = entry.rootBounds?.height ?? window.innerHeight;
          const top = entry.boundingClientRect.top;
          // Only a block that is just arriving from below, in a normal window, fades in.
          if (frozen || document.hidden || view > normalHeight * 1.25 || top < view * 0.85) continue;
          const shift = Number(getComputedStyle(el).getPropertyValue("--reveal-shift")) || 0;
          const anim = el.animate([HIDDEN, SHOWN], { duration: 700, delay: shift * 10, easing, fill: "backwards" });
          running.add(anim);
          const done = () => running.delete(anim);
          anim.addEventListener("finish", done);
          anim.addEventListener("cancel", done);
        }
      },
      // Starts a little before the block reaches the screen, so it is never seen before it fades.
      { rootMargin: "0px 0px 12% 0px" },
    );

    // A full-page screenshot makes the window much taller; a phone's address bar only nudges it.
    const onResize = () => {
      if (window.innerHeight > normalHeight * 1.25) finishAll();
      else normalHeight = window.innerHeight;
    };
    const onBeforePrint = () => {
      frozen = true;
      finishAll();
    };
    const onAfterPrint = () => {
      frozen = false;
    };

    const observeAll = () => {
      for (const el of document.querySelectorAll(".reveal")) if (!seen.has(el)) observer.observe(el);
    };
    observeAll();
    // Sections streamed in after this effect (Suspense boundaries) bring their own .reveal blocks.
    const mutations = new MutationObserver(observeAll);
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);

    return () => {
      mutations.disconnect();
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      finishAll();
    };
  }, [pathname]);

  return null;
}
