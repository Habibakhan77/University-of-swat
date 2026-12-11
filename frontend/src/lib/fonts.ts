import localFont from "next/font/local";

/*
 * All fonts are self-hosted (src/fonts, SIL Open Font License): the build never fetches from Google Fonts
 * and visitors' browsers never contact it. The files are Google Fonts' own subsets (latin, or arabic for
 * Nastaliq), downloaded once; see src/fonts/README.md for where each came from.
 */

/** Inter (variable: weight 100–900 and the optical-size axis, so large headings use the tighter "Display" cut). */
export const inter = localFont({
  src: "../fonts/inter-latin-opsz-wght.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter",
});

/**
 * Noto Nastaliq Urdu (variable, weight 400–700), Urdu script only (Google's "arabic" subset, as before). Not
 * preloaded: it loads only when Urdu text is rendered. English pages never download it (see nastaliqLabel).
 */
export const nastaliq = localFont({
  src: "../fonts/noto-nastaliq-urdu-arabic-wght.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  // No metric-matched fallback: Arial's metrics say nothing about Nastaliq.
  adjustFontFallback: false,
  variable: "--font-nastaliq",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC",
    },
  ],
});

/**
 * The same Nastaliq, cut down to the four letters of "اردو": the language switcher shows that one word on every
 * English page. With the full font (235 KB) English visitors downloaded all of Nastaliq for one word; this file is
 * 2 KB (Google Fonts' `text=` subset, shaping kept). Urdu pages use the full font as before.
 */
export const nastaliqLabel = localFont({
  src: "../fonts/noto-nastaliq-urdu-label-urdu.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-nastaliq-label",
});

/** The CSS variables of the fonts every page can use, for the <html> element of each root layout. */
export const fontVariables = `${inter.variable} ${nastaliq.variable} ${nastaliqLabel.variable}`;
