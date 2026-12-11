"use client";

import dynamic from "next/dynamic";
import { MessageCircleMore } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** The panel (knowledge loading, matching, the conversation) is its own chunk, fetched on first open. */
const AssistantPanel = dynamic(() => import("./assistant-panel"), { ssr: false });

export interface AssistantLabels {
  open: string;
  close: string;
  title: string;
  loading: string;
  /** Shown when the knowledge cannot load, with links to search and the contact page. */
  unavailable: string;
  search: string;
  contact: string;
}

/**
 * "Ask the University": a deep-green round button with a thin maroon ring, bottom-right (bottom-left in
 * Urdu). On hover or keyboard focus it widens into a pill that spells out its name (instantly, without
 * the slide, under reduced motion). While the panel is open the button is hidden, so the panel's own
 * close button is the only one; focus comes back here on close. This is all the page loads up front; the panel and everything it
 * needs load the first time it is opened, and stay mounted so the conversation survives closing it.
 */
export function AssistantLauncher({ labels, version }: { labels: AssistantLabels; /** Of the knowledge URL (assistantVersion). */ version: string }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const returnFocus = useRef(false);
  const close = () => {
    returnFocus.current = true;
    setOpen(false);
  };
  // Phones: blocks marked data-chat-avoid (the homepage stats card) keep their text clear of the button: while
  // one is in the bottom fifth of the screen, where the button floats, the button steps aside.
  const [avoid, setAvoid] = useState(false);
  useEffect(() => {
    const targets = document.querySelectorAll("[data-chat-avoid]");
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const inView = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target);
          else inView.delete(e.target);
        }
        setAvoid(inView.size > 0);
      },
      { rootMargin: "-80% 0px 0px 0px" },
    );
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, []);

  // After the render that shows the button again (it is hidden while the panel is open).
  useEffect(() => {
    if (open || !returnFocus.current) return;
    returnFocus.current = false;
    buttonRef.current?.focus();
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={mounted ? panelId : undefined}
        aria-haspopup="dialog"
        hidden={open}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        className={cn(
          // Phones: 48px, above the bottom safe area (home indicator); the footer leaves room for it (site-footer.tsx).
          "group fixed end-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 inline-flex h-12 min-w-12 items-center justify-center rounded-full bg-forest-800 text-grey-50 sm:end-6 sm:bottom-6 sm:h-14 sm:min-w-14",
          "shadow-lg shadow-forest-950/30 ring-2 ring-accent",
          "transition-[background-color,box-shadow,opacity,visibility] duration-200 ease-out hover:bg-forest-700 hover:shadow-xl",
          "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring print:hidden",
          // The `hidden` attribute alone loses to inline-flex.
          open && "hidden",
          // Phones only: out of the way (and out of the tab order) while a data-chat-avoid block is under it.
          avoid && "max-sm:invisible max-sm:opacity-0",
        )}
      >
        <MessageCircleMore aria-hidden className="ms-3 size-6 shrink-0 sm:ms-4" strokeWidth={1.9} />
        {/* Collapsed to nothing (still the button's name) until hover or keyboard focus. */}
        <span
          className={cn(
            "grid grid-cols-[0fr] overflow-hidden whitespace-nowrap",
            "group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr]",
            "motion-safe:transition-[grid-template-columns] motion-safe:duration-300 motion-safe:ease-out",
          )}
        >
          <span className="min-w-0 text-body-sm font-semibold">
            <span className="block ps-2 pe-5">{labels.open}</span>
          </span>
        </span>
        {/* Keeps the icon centred while collapsed: matches the icon's start margin. */}
        <span aria-hidden className="w-3 shrink-0 sm:w-4 group-hover:w-0 group-focus-visible:w-0 motion-safe:transition-[width] motion-safe:duration-300" />
      </button>
      {mounted ? <AssistantPanel id={panelId} open={open} version={version} labels={labels} onClose={close} /> : null}
    </>
  );
}
