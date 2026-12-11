"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One footer link column. From 640px: a heading and its list, always open. Phones: the heading is a button
 * that opens and closes the list (disclosure pattern), so the footer is four rows instead of a long page of
 * links. The links are always in the HTML (only hidden on phones until opened), so crawlers and no-JS
 * visitors on desktop see them all.
 */
export function FooterColumn({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const heading = "flex items-center gap-2 text-[0.9375rem] leading-snug font-bold tracking-[0.05em] text-white uppercase";

  return (
    <div className="flex min-w-0 flex-col gap-3 max-sm:gap-0">
      <h2 className={cn(heading, "max-sm:hidden xl:whitespace-nowrap")}>
        {icon}
        {title}
      </h2>
      <h2 className="sm:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className={cn(heading, "min-h-13 w-full justify-between rounded-sm text-start")}
        >
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
          <ChevronDown aria-hidden className={cn("size-5 shrink-0 transition-transform duration-200", open && "rotate-180")} />
        </button>
      </h2>
      <ul id={id} className={cn("flex flex-col gap-1 max-sm:gap-0 max-sm:pb-3", !open && "max-sm:hidden")}>
        {children}
      </ul>
    </div>
  );
}
