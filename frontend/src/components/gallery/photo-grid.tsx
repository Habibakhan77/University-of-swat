"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { SiteImage } from "@/lib/strapi/site";
import { ImageCredit } from "@/components/ui/image-credit";

const control =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

interface PhotoGridProps {
  photos: SiteImage[];
  album: string;
  /**
   * Square thumbnails, two to four a row, without the credit line (department pages); the credit shows in the
   * lightbox.
   */
  square?: boolean;
  /** Language of each caption (the photo's alt), when it is not English (e.g. Urdu captions from Strapi). */
  captionLangs?: string[];
}

/**
 * An album's photos, opened in a lightbox. The lightbox is a native modal <dialog>: focus stays inside it, Esc
 * closes it and focus returns to the photo. The arrow keys follow the reading direction. Captions and
 * credits are the photos' own metadata, in English unless `captionLangs` says otherwise.
 */
export function PhotoGrid({ photos, album, square = false, captionLangs }: PhotoGridProps) {
  const t = useTranslations("gallery");
  const rtl = useLocale() === "ur";
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<number | null>(null);

  const open = (index: number) => {
    setCurrent(index);
    dialog.current?.showModal();
  };
  const move = (step: number) => setCurrent((i) => (i === null ? i : (i + step + photos.length) % photos.length));
  const onKeyDown = (event: KeyboardEvent) => {
    if (photos.length < 2) return;
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === forward) move(1);
    else if (event.key === back) move(-1);
    else return;
    event.preventDefault();
  };
  const photo = current === null ? undefined : photos[current];

  return (
    <>
      <ul className={square ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" : "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"}>
        {photos.map((p, i) => (
          <li key={p.src} className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => open(i)}
              className={`group/photo relative block ${square ? "aspect-square" : "aspect-4/3"} w-full cursor-zoom-in overflow-hidden rounded-2xl bg-surface-sunken ring-1 ring-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
            >
              <span className="sr-only">{t("openPhoto")}: </span>
              <Image
                src={p.src}
                alt={p.alt}
                lang={captionLangs?.[i] ?? "en"}
                fill
                sizes={square ? "(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw" : "(min-width: 1280px) 340px, (min-width: 768px) 33vw, 50vw"}
                className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover/photo:scale-[1.04]"
              />
            </button>
            {p.credit && !square ? (
              <p className="truncate text-caption text-fg-subtle">
                <bdi lang="en" dir="ltr">
                  {p.credit.text}
                </bdi>
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={album}
        onClose={() => setCurrent(null)}
        onKeyDown={onKeyDown}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-forest-950 text-white backdrop:bg-black/80"
      >
        {photo && current !== null ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <p className="min-w-0 truncate text-body-sm font-semibold">
                {album}
                <span className="ms-3 font-normal text-white/80" aria-live="polite">
                  {t("position", { current: current + 1, total: photos.length })}
                </span>
              </p>
              <button type="button" onClick={() => dialog.current?.close()} className={control}>
                <X aria-hidden className="size-5" />
                <span className="sr-only">{t("close")}</span>
              </button>
            </div>

            <div className="relative min-h-0 flex-1">
              <Image key={photo.src} src={photo.src} alt={photo.alt} lang={captionLangs?.[current] ?? "en"} fill sizes="100vw" className="object-contain" />
            </div>

            <div className="flex items-center gap-3 px-4 py-4 sm:gap-6 sm:px-6">
              {photos.length > 1 ? (
                <button type="button" onClick={() => move(-1)} className={control}>
                  <ChevronLeft aria-hidden className="size-6 rtl:-scale-x-100" />
                  <span className="sr-only">{t("previous")}</span>
                </button>
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <p lang={captionLangs?.[current] ?? "en"} dir="auto" className="line-clamp-3 max-w-3xl text-body-sm text-pretty sm:text-body">
                  {photo.alt}
                </p>
                <ImageCredit credit={photo.credit} className="max-w-full" />
              </div>
              {photos.length > 1 ? (
                <button type="button" onClick={() => move(1)} className={control}>
                  <ChevronRight aria-hidden className="size-6 rtl:-scale-x-100" />
                  <span className="sr-only">{t("next")}</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
