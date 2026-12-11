"use client";

import { useState, useSyncExternalStore } from "react";
import { BadgeCheck, Check, Copy, FileDown, GraduationCap, Mail, Share2 } from "lucide-react";
import { cn } from "@/lib/cn";

const subscribe = () => () => {};
const canShareNatively = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/** Copies text and reports which item was copied for 2.5 s (for the tick and the live region). */
function useCopy<K extends string>(fallbackPrompt: (kind: K) => string) {
  const [status, setStatus] = useState<K | null>(null);
  const copy = async (text: string, kind: K) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(kind);
      window.setTimeout(() => setStatus(null), 2500);
    } catch {
      window.prompt(fallbackPrompt(kind), text);
    }
  };
  return { status, copy };
}

/** Outside links in the button row. The icon is picked here: components can't be passed from the server. */
export interface ProfileActionLink {
  kind: "scholar" | "orcid" | "cv";
  href: string;
  label: string;
}

const ICONS = { scholar: GraduationCap, orcid: BadgeCheck, cv: FileDown } as const;

interface ProfileActionsProps {
  email: string | null;
  links: ProfileActionLink[];
  /** Absolute URL of the profile, for Share. */
  url: string;
  title: string;
  labels: { email: string; share: string; linkCopied: string; copyEmail: string; emailCopied: string; newTab: string };
}

const base =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-body-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,filter] duration-150";
const primary = cn(base, "bg-forest-700 px-5 text-white shadow-sm hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-700");
const outline = cn(base, "border border-line-strong bg-surface text-fg hover:border-fac hover:text-fac");

/**
 * The row of actions on a profile: Email (mailto), Google Scholar / ORCID / CV when set, and Share (the
 * system share sheet where the browser has one, otherwise the profile link is copied). Under it, the email
 * address with a copy button.
 */
export function ProfileActions({ email, links, url, title, labels }: ProfileActionsProps) {
  const { status, copy } = useCopy<"link" | "email">((kind) => (kind === "email" ? labels.copyEmail : labels.share));
  const native = useSyncExternalStore(subscribe, canShareNatively, () => false);

  const share = () => {
    if (native) navigator.share({ title, url }).catch(() => undefined);
    else void copy(url, "link");
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <ul className="flex flex-wrap gap-2">
        {email ? (
          <li>
            <a href={`mailto:${email}`} className={primary}>
              <Mail aria-hidden className="size-4" />
              {labels.email}
            </a>
          </li>
        ) : null}
        {links.map(({ kind, href, label }) => {
          const LinkIcon = ICONS[kind];
          return (
            <li key={kind}>
              <a href={href} target="_blank" rel="noopener noreferrer" className={outline}>
                <LinkIcon aria-hidden className="size-4 text-fac" />
                {label}
                <span className="sr-only"> ({labels.newTab})</span>
              </a>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={share} className={outline}>
            {status === "link" ? <Check aria-hidden className="size-4 text-success-soft-fg" /> : <Share2 aria-hidden className="size-4 text-fac" />}
            {labels.share}
          </button>
        </li>
      </ul>
      {email ? (
        <button
          type="button"
          onClick={() => void copy(email, "email")}
          title={labels.copyEmail}
          className="inline-flex min-h-8 max-sm:min-h-11 max-w-full cursor-copy items-center gap-2 rounded-lg text-body-sm text-fg-muted transition-colors hover:text-fg"
        >
          <Mail aria-hidden className="size-4 shrink-0 text-fac" />
          <span lang="en" dir="ltr" className="min-w-0 break-all">
            {email}
          </span>
          {status === "email" ? <Check aria-hidden className="size-4 shrink-0 text-success-soft-fg" /> : <Copy aria-hidden className="size-3.5 shrink-0 opacity-70" />}
          <span className="sr-only">, {labels.copyEmail}</span>
        </button>
      ) : null}
      <p role="status" aria-live="polite" className={cn("text-caption font-medium text-success-soft-fg", !status && "sr-only")}>
        {status === "link" ? labels.linkCopied : status === "email" ? labels.emailCopied : ""}
      </p>
    </div>
  );
}
