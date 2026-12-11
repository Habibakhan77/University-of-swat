"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowRight, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { SmartLink } from "@/components/layout/smart-link";
import { Initials } from "@/components/ui/initials";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import type { WelcomePopup as Popup } from "@/lib/strapi/welcome-popup";
import { WELCOME_STORAGE_KEY, welcomeDue } from "./welcome-popup-state";

/** Opens a moment after it loads, so it never competes with the page. */
const OPEN_DELAY = 1200;

interface Labels {
  title: string;
  readMessage: string;
  continue: string;
  close: string;
  source: string;
}

/**
 * Welcome popup for a first visit to the homepage: the Vice Chancellor's photo, words quoted exactly from
 * his published message, his name and title, and "Read message" / "Continue". A native <dialog> (focus
 * stays inside, Esc closes, the page behind is inert); a click outside closes it too. Shown once per
 * version (localStorage), only between its start and end dates. Reduced motion: no entrance animation.
 * Loaded by WelcomePopupLazy after the page is interactive. Every way out (Continue, ×, Esc, the
 * backdrop, "Read message", leaving the page) closes the modal, so scrolling and clicks always come back.
 */
export function WelcomePopup({ popup, labels, messageHref }: { popup: Popup; labels: Labels; messageHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    let seen = false;
    try {
      seen = window.localStorage.getItem(WELCOME_STORAGE_KEY) === popup.version;
    } catch {
      // Storage blocked: show it, it just won't be remembered.
    }
    if (seen || !welcomeDue(popup.startDate, popup.endDate)) return;
    const timer = window.setTimeout(() => {
      if (!dialog.open) dialog.showModal();
    }, OPEN_DELAY);
    return () => {
      window.clearTimeout(timer);
      // Leaving the page while it is open ("Read message", the Back button): the router keeps the homepage
      // mounted but hidden, and a modal <dialog> still open there would keep the next page inert and the
      // document unscrollable (html:has(dialog:modal) in globals.css). Close it whenever it is hidden.
      if (dialog.open) dialog.close();
    };
  }, [popup.version, popup.startDate, popup.endDate]);

  const remember = () => {
    try {
      window.localStorage.setItem(WELCOME_STORAGE_KEY, popup.version);
    } catch {
      // Not remembered; nothing else to do.
    }
  };
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome-title"
      aria-describedby="welcome-quote"
      onClose={remember}
      // A click on the backdrop lands on the <dialog> itself (the card fills its box).
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className={cn(
        "m-auto w-[min(32rem,calc(100vw-2rem))] max-w-none overflow-visible bg-transparent p-0 text-fg backdrop:bg-forest-950/70 backdrop:backdrop-blur-[2px]",
        "opacity-100 transition-[opacity,translate,display,overlay] transition-discrete duration-300 open:translate-y-0 starting:open:translate-y-3 starting:open:opacity-0 motion-reduce:transition-none",
      )}
    >
      <div className="relative overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-line">
        {/* A thin logo-gold line on green: the brand header of the card. */}
        <div aria-hidden className="h-24 bg-forest-900">
          <div className="h-1 bg-[var(--logo-gold,var(--color-accent))]" />
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={labels.close}
          className="absolute end-3 top-4 flex size-11 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <X aria-hidden className="size-5" />
        </button>

        <div className="-mt-14 flex flex-col items-center gap-4 px-6 pb-6 text-center sm:px-8 sm:pb-8">
          <div className="relative size-28 overflow-hidden rounded-full bg-primary-soft ring-4 ring-surface">
            {popup.photo ? (
              <Image src={popup.photo.src} alt={popup.photo.alt || popup.name} fill sizes="112px" className="object-cover object-top" />
            ) : (
              <Initials name={popup.name} lang={popup.lang} className="text-3xl text-primary-text" />
            )}
          </div>
          <h2 id="welcome-title" className="text-heading-md text-balance text-fg">
            {labels.title}
          </h2>
          <figure className="flex flex-col gap-3">
            <blockquote id="welcome-quote" lang={popup.quoteLang} dir="ltr" cite={popup.sourceUrl ?? undefined} className="text-body-lg text-pretty text-fg-muted">
              <p>“{popup.quote}”</p>
            </blockquote>
            <figcaption className="flex flex-col" lang={popup.lang}>
              <span className="text-body font-semibold text-fg">{popup.name}</span>
              {popup.designation ? <span className="text-body-sm text-fg-muted">{popup.designation}</span> : null}
              {popup.sourceUrl ? (
                <SmartLink href={popup.sourceUrl} external className="mt-1 text-caption text-fg-subtle underline underline-offset-3 hover:text-primary-text max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                  {labels.source}
                </SmartLink>
              ) : null}
            </figcaption>
          </figure>
          <div className="mt-2 flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <button type="button" onClick={close} autoFocus className={buttonVariants({ variant: "outline", size: "lg" })}>
              {labels.continue}
            </button>
            <Link href={messageHref} onClick={close} className={buttonVariants({ variant: "primary", size: "lg" })}>
              {labels.readMessage}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
