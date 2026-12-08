"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { SmartLink } from "@/components/layout/smart-link";
import type { DocumentItem } from "@/lib/strapi/admissions";

export interface GuideStep {
  id: string;
  title: string;
  panel: ReactNode;
}

const STEP_EVENT = "uswat-guide-step";
/** The step number in the URL ("#step-3" → 3), or 1. */
const hashStep = () => {
  const m = /^#step-(\d+)$/.exec(window.location.hash);
  return m ? Number(m[1]) : 1;
};
const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  window.addEventListener(STEP_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(STEP_EVENT, onChange);
  };
};

/**
 * The admission guide: five steps with a progress bar, one step at a time. The step is in the URL
 * (#step-3), so Back/Forward and shared links work. Before hydration (or without JavaScript) every
 * step shows, in order, so the whole guide is readable and indexed.
 */
export function AdmissionGuide({ steps }: { steps: GuideStep[] }) {
  const t = useTranslations("admissionGuide");
  // null on the server and before hydration: every step shows.
  const fromHash = useSyncExternalStore<number | null>(subscribeHash, hashStep, () => null);
  const current = fromHash === null ? null : fromHash >= 1 && fromHash <= steps.length ? fromHash - 1 : 0;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // After Back / Next, move focus to the new step's heading (not on the first render).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [current]);

  const go = (n: number) => {
    moved.current = true;
    window.history.pushState(null, "", `#step-${n + 1}`);
    window.dispatchEvent(new Event(STEP_EVENT));
  };

  const active = current ?? 0;
  const interactive = current !== null;
  const progress = ((active + 1) / steps.length) * 100;

  return (
    <div className="flex flex-col gap-6">
      {/* Progress: the bar, then the five steps as links (each one jumps to its step). */}
      <nav aria-label={t("progressLabel")} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-3 text-body-sm">
          <span className="font-semibold text-fg">{t("stepOf", { n: active + 1, total: steps.length })}</span>
          <span className="text-fg-muted">{steps[active]?.title}</span>
        </div>
        <div
          role="progressbar"
          aria-label={t("progressLabel")}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={active + 1}
          aria-valuetext={t("stepOf", { n: active + 1, total: steps.length })}
          className="h-2 overflow-hidden rounded-full bg-canvas-subtle"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {steps.map((s, i) => {
            const done = i < active;
            const here = i === active;
            return (
              <li key={s.id} className="min-w-0">
                <a
                  href={`#step-${i + 1}`}
                  aria-current={here ? "step" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    go(i);
                  }}
                  className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:text-start"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-body-sm font-bold tabular transition-colors",
                      here ? "bg-primary text-primary-fg" : done ? "bg-primary-soft text-primary-soft-fg" : "bg-canvas-subtle text-fg-muted group-hover:bg-primary-soft",
                    )}
                  >
                    {done ? <Check className="size-4" /> : i + 1}
                  </span>
                  <span className={cn("hidden text-caption leading-tight sm:block", here ? "font-semibold text-fg" : "text-fg-muted")}>{s.title}</span>
                  <span className="sr-only sm:hidden">{s.title}</span>
                  {done ? <span className="sr-only">({t("done")})</span> : null}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex flex-col gap-6">
        {steps.map((s, i) => (
          <section
            key={s.id}
            id={`step-${i + 1}`}
            aria-labelledby={`${s.id}-title`}
            hidden={interactive && i !== active}
            className="flex scroll-mt-28 flex-col gap-5 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-body font-bold text-primary-fg tabular">
                {i + 1}
              </span>
              <h2 id={`${s.id}-title`} ref={i === active ? headingRef : undefined} tabIndex={-1} className="text-heading-lg text-fg outline-none">
                <span className="sr-only">{t("stepOf", { n: i + 1, total: steps.length })}: </span>
                {s.title}
              </h2>
            </div>
            {s.panel}
            {interactive ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {i > 0 ? (
                  <Button variant="outline" size="md" onClick={() => go(i - 1)} leadingIcon={<ArrowLeft aria-hidden className="rtl:-scale-x-100" />}>
                    {t("back")}
                  </Button>
                ) : (
                  <span />
                )}
                {i < steps.length - 1 ? (
                  <Button size="md" onClick={() => go(i + 1)} trailingIcon={<ArrowRight aria-hidden className="rtl:-scale-x-100" />}>
                    {t("next", { step: steps[i + 1]?.title ?? "" })}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------- Documents checklist (ticks saved in this browser only) ---------- */

const STORAGE_KEY = "uswat-admission-documents";
const EVENT = "uswat-admission-documents";

function readTicks(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

let cache: { raw: string | null; ticks: string[] } = { raw: null, ticks: [] };
function snapshot(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cache.raw) cache = { raw, ticks: readTicks() };
  return cache.ticks;
}
const NONE: string[] = [];
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
};

/**
 * Tickable list of the documents the official advertisement asks for. A tick is remembered by the
 * item's text, in this browser only (localStorage); nothing is sent anywhere.
 */
export function DocumentsChecklist({ items, lang }: { items: DocumentItem[]; lang?: string }) {
  const t = useTranslations("admissionGuide");
  const ticks = useSyncExternalStore(subscribe, snapshot, () => NONE);
  const ticked = new Set(ticks);
  const done = items.filter((i) => ticked.has(i.label)).length;

  const save = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable (private mode): the ticks just aren't remembered.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const toggle = (label: string) => save(ticked.has(label) ? ticks.filter((x) => x !== label) : [...ticks, label]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-body-sm font-semibold text-fg">
          {t("ready", { done, total: items.length })}
        </p>
        {done ? (
          <Button variant="ghost" size="sm" onClick={() => save([])} leadingIcon={<RotateCcw aria-hidden />}>
            {t("clearTicks")}
          </Button>
        ) : null}
      </div>
      <ul lang={lang} className="flex flex-col gap-2">
        {items.map((item, i) => {
          const id = `doc-${i}`;
          const on = ticked.has(item.label);
          return (
            <li key={item.label} className={cn("flex gap-3 rounded-xl border p-4 transition-colors", on ? "border-primary-text/30 bg-primary-soft" : "border-line bg-canvas")}>
              <input id={id} type="checkbox" checked={on} onChange={() => toggle(item.label)} aria-describedby={item.detail ? `${id}-detail` : undefined} className="mt-1 size-5 shrink-0 accent-[var(--color-primary)]" />
              <div className="flex min-w-0 flex-col gap-1">
                <label htmlFor={id} className={cn("cursor-pointer text-body font-semibold text-fg", on && "line-through decoration-primary-text/50")}>
                  {item.label}
                </label>
                {item.detail ? (
                  <p id={`${id}-detail`} className="text-body-sm text-fg-muted">
                    {item.detail}
                  </p>
                ) : null}
                {item.sourceUrl ? (
                  <SmartLink href={item.sourceUrl} external externalIcon={false} className="inline-flex w-fit items-center gap-1 text-caption text-fg-subtle underline underline-offset-3 hover:text-primary-text">
                    {t("source")}
                    <ExternalLink aria-hidden className="size-3" />
                  </SmartLink>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-caption text-fg-subtle">{t("savedLocally")}</p>
    </div>
  );
}
