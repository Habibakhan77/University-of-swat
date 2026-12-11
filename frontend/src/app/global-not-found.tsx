import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";
import en from "../../messages/en.json";
import ur from "../../messages/ur.json";
import { ThemeScript } from "@/components/theme/theme-script";

export const metadata: Metadata = { title: "Page not found · University of Swat", robots: { index: false, follow: !SNAPSHOT_MODE } };

/**
 * Last-resort 404 for URLs that match no route at all (the localized 404 lives in
 * [locale]/not-found.tsx). It replaces a pass-through app/layout.tsx, so [locale]/layout.tsx is the
 * real root layout and "locale" is a root param readable through next/root-params. Bilingual, since
 * the language of an unmatched URL is unknown.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning className={fontVariables}>
      <head>
        {/* Same theme as the rest of the site: dark stays dark. */}
        <ThemeScript />
      </head>
      <body className="flex min-h-dvh items-center justify-center bg-canvas p-6 text-fg">
        <div className="flex max-w-md flex-col gap-4 text-center">
          <p className="text-overline text-accent-text uppercase">Error 404</p>
          <h1 className="text-heading-xl">Page not found</h1>
          <p lang="ur" dir="rtl" className="font-urdu text-body text-fg-muted">
            یہ صفحہ موجود نہیں۔
          </p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/" className="font-semibold text-primary-text underline underline-offset-4">
              University of Swat — home
            </Link>
            <Link href="/ur" lang="ur" dir="rtl" className="font-urdu font-semibold text-primary-text underline underline-offset-4">
              جامعہ سوات — سرورق
            </Link>
          </div>
        </div>
        {/* Snapshot mode only: the same small preview line as the site footer, in both languages. */}
        {SNAPSHOT_MODE ? (
          <div role="note" className="fixed inset-x-0 bottom-0 flex flex-col items-center gap-0.5 px-4 pb-3 text-center text-caption text-fg-muted">
            <p>{en.common.previewNotice}</p>
            <p lang="ur" dir="rtl" className="font-urdu">
              {ur.common.previewNotice}
            </p>
          </div>
        ) : null}
      </body>
    </html>
  );
}
