import { TriangleAlert } from "lucide-react";

/**
 * Snapshot mode only (docs/PREVIEW.md): a slim strip above every page saying this is a preview, not the
 * official website. Not dismissible, and not hidden on print.
 */
export function PreviewBanner({ text, lang }: { text: string; lang?: string }) {
  return (
    <div role="note" lang={lang} className="bg-secondary text-secondary-fg">
      <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-body-sm font-semibold">
        <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
        {text}
      </p>
    </div>
  );
}
