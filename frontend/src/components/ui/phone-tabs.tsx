"use client";

import { useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface PhoneTab {
  key: string;
  label: string;
  /** Server-rendered content of the panel. */
  content: ReactNode;
  /** Classes of the panel's wrapper (its place in the desktop grid). */
  className?: string;
}

const PHONE_QUERY = "(width < 40rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Phones only (below 640px): two or more blocks become tabs in one card (WAI-ARIA tabs pattern: arrow keys,
 * Home and End, one tab stop). From 640px the tab bar is gone and the wrapper is `display: contents`, so the
 * panels sit in the parent's grid exactly as before. Without JavaScript the first panel shows on phones.
 */
export function PhoneTabs({ tabs, label, className }: { tabs: PhoneTab[]; label: string; className?: string }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // Tab roles only where the tabs are visible (server render: none, as on desktop).
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_QUERY).matches, () => false);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>;
    let next: number | null = null;
    if (event.key in step) next = (active + step[event.key] + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <div
      className={cn(
        "max-sm:overflow-hidden max-sm:rounded-2xl max-sm:bg-surface max-sm:shadow-md max-sm:ring-1 max-sm:ring-line sm:contents",
        className,
      )}
    >
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex border-b border-line sm:hidden">
        {tabs.map((tab, i) => (
          <button
            key={tab.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${id}-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`${id}-panel-${tab.key}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={cn(
              "relative min-h-12 flex-1 px-3 text-body-sm font-semibold transition-colors focus-visible:outline-offset-[-3px]",
              i === active
                ? "text-primary-text after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary-text"
                : "text-fg-muted hover:text-fg",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.key}
          id={`${id}-panel-${tab.key}`}
          role={phone ? "tabpanel" : undefined}
          aria-labelledby={phone ? `${id}-tab-${tab.key}` : undefined}
          className={cn(i !== active && "max-sm:hidden", tab.className)}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
