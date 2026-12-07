import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface BalancedGridProps<T> {
  items: T[];
  /** Stable key of an item. */
  getKey: (item: T) => string;
  /** `horizontal` is true when there is a single item: render it as a wide card (photo beside the text). */
  render: (item: T, horizontal: boolean) => ReactNode;
  className?: string;
}

/**
 * Cards three to a row on desktop, two on tablets and one on phones, without half-empty rows: a last row that is
 * not full is centred, and a single item is one full-width horizontal card. A list, so screen readers announce
 * the number of items.
 */
export function BalancedGrid<T>({ items, getKey, render, className }: BalancedGridProps<T>) {
  if (items.length === 1) {
    return (
      <ul className={className}>
        <li>{render(items[0], true)}</li>
      </ul>
    );
  }
  return (
    <ul className={cn("flex flex-wrap justify-center gap-4", className)}>
      {items.map((item) => (
        <li key={getKey(item)} className="w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
          {render(item, false)}
        </li>
      ))}
    </ul>
  );
}
