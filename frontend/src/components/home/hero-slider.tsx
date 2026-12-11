import Image from "next/image";
import { ArrowRight, GraduationCap } from "lucide-react";
import { cn } from "@/lib/cn";
import { heroSerif } from "@/lib/hero-font";
import type { Locale } from "@/i18n/routing";
import type { HeroSlide } from "@/lib/strapi/home";
import { buttonVariants } from "@/components/ui/button";
import { MountainMark } from "@/components/brand/motifs";
import { SmartLink } from "@/components/layout/smart-link";
import { ImageCredit } from "@/components/ui/image-credit";
import { fillTemplate, HERO_ID, HERO_IMAGE_POSITION, HERO_IMAGE_QUALITY, HERO_IMAGE_SIZES, heroFraming, type HeroLabels } from "./hero-shared";
import { HeroEnhancer } from "./hero-enhancer";

export type { HeroLabels } from "./hero-shared";

interface HeroSliderProps {
  slides: HeroSlide[];
  locale: Locale;
  /** The page's h1. Stays put while the slides change. */
  heading: string;
  labels: HeroLabels;
}

/** Phones: the two buttons share one row, each half the width, text centred (wraps rather than overflows). */
const heroButtonPhone = "max-sm:h-auto max-sm:min-h-12 max-sm:min-w-0 max-sm:flex-1 max-sm:justify-center max-sm:px-3 max-sm:py-2 max-sm:text-center max-sm:text-body-sm max-sm:leading-tight max-sm:whitespace-normal";

/** Highlighted runs of a title (marked with *asterisks* in Strapi); a run that ends the title gets its own line. */
function SlideTitle({ slide }: { slide: HeroSlide }) {
  const parts = slide.titleParts;
  return parts.map((part, i) => {
    if (!part.highlight) return <span key={i}>{part.text}</span>;
    // Highlighted runs stay white (no underline art): the scrim is tuned for white text.
    const word = (
      <span className="relative inline-block max-w-full text-white">
        {part.text}
      </span>
    );
    return i === parts.length - 1 && i > 0 ? (
      <span key={i} className="block">
        {word}
      </span>
    ) : (
      <span key={i}>{word}</span>
    );
  });
}

/**
 * Homepage hero, following the WAI-ARIA carousel pattern.
 *
 * Layout: on phones (below 640px) the hero is about 65% of the screen tall. The photo, centred on the gate, fills
 * its top 62% and stays clear; only its lower edge fades into the green, where the text (two buttons side by
 * side) sits in the bottom 45%. The photo is drawn at a shape close to its own, so it is barely enlarged. From 1280px the slide photo fills the whole hero; the text sits on it on the reading side (left in
 * English, right in Urdu) over a soft dark gradient that keeps the photo bright. On narrower screens the photo is a
 * 3:2 (2:1 on tablets) box above the text, so wide subjects such as the main gate are shown whole. A soft wave in the page colour
 * closes the section.
 *
 * A Server Component: the first slide (photo priority-loaded, text and buttons) is plain HTML and CSS,
 * so it paints without waiting for any JavaScript. Once the browser is idle, HeroEnhancer loads the
 * interactive part (hero-interactive.tsx): the other photos, the dots and buttons, and autoplay. Until
 * then a look-alike of the controls holds their place, so nothing moves when they arrive.
 *
 * All slide texts share one grid cell, so the block is as tall as the tallest one; inactive slides are
 * hidden, aria-hidden and inert. The photo box has a fixed aspect ratio on phones and fills the section
 * height on desktop, so nothing shifts while photos load.
 */
export function HeroSlider({ slides, locale, heading, labels }: HeroSliderProps) {
  const count = slides.length;
  if (!count) return null;
  const first = slides[0];
  const firstFraming = first.image ? heroFraming(first.image, first.focalPoint) : null;

  return (
    <section
      id={HERO_ID}
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="group/hero relative isolate overflow-hidden bg-forest-950 text-white max-sm:flex max-sm:min-h-[max(65svh,28rem)] max-sm:flex-col max-sm:justify-end"
    >
      {/* Phones: the photo fills the top 62% of the hero and fades into the green behind the text. From 1280px it
          fills the hero and the text sits on it; in between the whole photo sits above the text. */}
      <div className="relative -z-10 isolate aspect-[3/2] overflow-hidden max-sm:absolute max-sm:inset-x-0 max-sm:top-0 max-sm:h-[62%] max-sm:aspect-auto sm:aspect-[2/1] xl:absolute xl:inset-0 xl:aspect-auto">
        {/* First photo; the interactive part stacks the others above it and hides this one (data-off). */}
        <div aria-hidden data-hero-first className="absolute inset-0 -z-20 transition-opacity duration-1000 ease-out data-off:opacity-0">
          {first.image ? (
            <Image
              src={first.image.src}
              alt=""
              fill
              sizes={HERO_IMAGE_SIZES}
              quality={HERO_IMAGE_QUALITY}
              preload
              fetchPriority="high"
              style={firstFraming?.style}
              className={cn("object-cover", HERO_IMAGE_POSITION, firstFraming?.kenBurns && "hero-kenburns")}
            />
          ) : null}
        </div>
        {count > 1 ? <HeroEnhancer slides={slides} labels={labels} /> : null}

        {/*
          Legibility with the photo still bright: one soft dark-green gradient behind the text only (.hero-scrim
          in globals.css). From 1280px it runs from the reading side (left, mirrored to the right in Urdu) and
          clears by about 45% of the width; on narrower screens the text is below the photo, so it only blends
          the photo's bottom edge into the green. Checked for WCAG AA contrast over every slide photo.
        */}
        <div aria-hidden className="hero-scrim absolute inset-0 -z-10" />

        {first.image?.credit ? (
          <div data-hero-first className="absolute end-3 top-3 z-10 flex max-w-[min(32rem,calc(100%-1.5rem))] justify-end data-off:hidden sm:end-5 sm:top-4">
            <ImageCredit credit={first.image.credit} className="max-w-full" />
          </div>
        ) : null}
      </div>

      {/* Placed lower in Urdu and on very wide screens, so it never covers the lettering on the gate photo.
          Text on the reading side; the subtle shadow only softens the edges, the gradient carries the contrast. */}
      <div className="hero-text-shadow pointer-events-none relative mx-auto flex w-full max-w-[calc(var(--container-wide)+2*var(--spacing-gutter))] items-end px-gutter pt-8 pb-12 max-sm:pt-24 max-sm:pb-5 sm:pb-16 xl:min-h-[max(41rem,36vw)] xl:items-center xl:pt-12 xl:pb-24 xl:rtl:items-end xl:rtl:pb-6 min-[120rem]:items-end">
        <div className="pointer-events-auto relative isolate flex w-full min-w-0 max-w-[35rem] flex-col xl:w-[46%]">
          <div aria-hidden className="hero-text-shade hidden xl:block" />
          {/* The mountain mark is centred over the eyebrow; the pair sits on the reading side. Phones keep it for
              screen readers only: it repeats the slide title, and there it would sit on the clear photo. */}
          <h1 className="mb-5 flex w-fit max-sm:sr-only flex-col items-center gap-2.5 text-overline tracking-[0.3em] text-white uppercase">
            <MountainMark />
            {heading}
          </h1>

          {/*
            The column is minmax(0, 1fr) so long Nastaliq lines wrap inside the panel (an auto track grows to
            the widest line's min-content and pushed RTL text past the screen edge). text-start keeps it on
            the reading side: left in English, right in Urdu.
          */}
          <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] text-start">
            {slides.map((slide, i) => {
              const lang = slide.lang !== locale ? slide.lang : undefined;
              // The serif display face is Latin only: Urdu headlines keep Nastaliq.
              const serif = slide.lang === "en";
              return (
                <div
                  key={slide.id}
                  id={`${HERO_ID}-slide-${i}`}
                  data-hero-slide={i}
                  data-current={i === 0 ? "" : undefined}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={fillTemplate(labels.slide, { current: i + 1, total: count })}
                  aria-hidden={i === 0 ? undefined : true}
                  inert={i !== 0}
                  className={cn(
                    "col-start-1 row-start-1 flex flex-col items-start gap-6 max-sm:gap-4 transition-[opacity,translate] duration-700 ease-out-expo",
                    "pointer-events-none translate-y-3 opacity-0 motion-reduce:translate-y-0",
                    "data-current:pointer-events-auto data-current:translate-y-0 data-current:opacity-100",
                  )}
                >
                  <p
                    lang={lang}
                    className={cn(
                      "text-pretty text-white",
                      serif
                        ? cn(heroSerif.className, "text-[clamp(2.125rem,1.2rem+3vw,4rem)] leading-[1.12] tracking-[-0.01em] max-sm:text-[1.875rem]")
                        : "text-display-lg",
                    )}
                  >
                    <SlideTitle slide={slide} />
                  </p>
                  {slide.subtitle ? (
                    <p lang={lang} className="text-[1.125rem] leading-relaxed text-pretty text-white max-sm:line-clamp-2 max-sm:text-[0.9375rem]">
                      {slide.subtitle}
                    </p>
                  ) : null}
                  {slide.primary || slide.secondary ? (
                    <div className="mt-1 flex flex-wrap items-center gap-3 max-sm:w-full max-sm:flex-nowrap">
                      {slide.primary ? (
                        <SmartLink
                          href={slide.primary.href}
                          external={slide.primary.external}
                          externalIcon={false}
                          className={cn(buttonVariants({ variant: "accent", size: "lg" }), "group/cta rounded-full bg-grey-25 px-6 text-forest-800 shadow-lg shadow-black/25 hover:bg-forest-50", heroButtonPhone)}
                        >
                          <GraduationCap aria-hidden className="max-sm:hidden" />
                          {slide.primary.label}
                          <ArrowRight
                            aria-hidden
                            className="transition-transform duration-150 max-sm:hidden group-hover/cta:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/cta:-translate-x-0.5"
                          />
                        </SmartLink>
                      ) : null}
                      {slide.secondary ? (
                        <SmartLink
                          href={slide.secondary.href}
                          external={slide.secondary.external}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "lg" }),
                            "rounded-full bg-white/10 px-6 text-white ring-[1.5px] ring-white/85 ring-inset backdrop-blur-sm hover:bg-white/22 hover:text-white",
                            heroButtonPhone,
                          )}
                        >
                          {slide.secondary.label}
                        </SmartLink>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {count > 1 ? (
            <div id={`${HERO_ID}-controls`} className="mt-6 max-sm:mt-2 flex items-center gap-4 [--ring:var(--color-forest-200)]">
              {/* Look-alike of the dots (not interactive) until the real controls are portaled in here. */}
              <div aria-hidden className="flex items-center gap-1 group-data-enhanced/hero:hidden">
                {slides.map((slide, i) => (
                  <span key={slide.id} className="flex h-11 min-w-6 max-sm:min-w-11 items-center justify-center">
                    <span className={cn("block h-2.5 rounded-full", i === 0 ? "w-8 bg-[var(--logo-gold,var(--color-grey-25))]" : "w-2.5 ring-[1.5px] ring-white/85 ring-inset")} />
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

    </section>
  );
}
