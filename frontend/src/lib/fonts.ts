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
 * Noto Nastaliq Urdu (variable, weight 400–700), Urdu script only. Not preloaded: English pages never
 * download it; it loads only when Urdu text is rendered.
 */
export const nastaliq = localFont({
  src: "../fonts/noto-nastaliq-urdu-arabic-wght.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  // No metric-matched fallback: Arial's metrics say nothing about Nastaliq, and a fallback face here would
  // catch Latin characters before the Nastaliq Latin family below.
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
 * The Latin letters and digits of Noto Nastaliq Urdu, for Latin text inside Urdu paragraphs (as Google's
 * stylesheet served them before). A separate family because each file needs its own unicode-range; the
 * browser downloads it only when such characters appear in Nastaliq text.
 */
export const nastaliqLatin = localFont({
  src: "../fonts/noto-nastaliq-urdu-latin-wght.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-nastaliq-latin",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

/** The CSS variables of the fonts every page can use, for the <html> element of each root layout. */
export const fontVariables = `${inter.variable} ${nastaliq.variable} ${nastaliqLatin.variable}`;
