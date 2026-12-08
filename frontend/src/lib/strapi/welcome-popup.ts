import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { guarded, localizedSingle, populateImage, safely, toImage, type Doc, type Loaded } from "./query";
import type { SiteImage } from "./site";
import type { StrapiMedia } from "./types";
import { getVcMessage, VC_WORDS_LANG } from "./vc-message";

/**
 * Homepage welcome popup (Strapi single type "Welcome popup"). The quote is verbatim from a published
 * message and is never translated: render it with lang="en". Photo, name and designation fall back to
 * the VC Message. The date window is checked in the browser, so a cached page still opens and closes on
 * the right day.
 */
export interface WelcomePopup {
  quote: string;
  quoteLang: string;
  sourceUrl: string | null;
  photo: SiteImage | null;
  name: string;
  designation: string | null;
  /** Language of name and designation. */
  lang: Locale;
  startDate: string | null;
  endDate: string | null;
  /** Changes when the quote or dates change (the same in every language), so an edited welcome shows once more. */
  version: string;
}

interface StrapiWelcomePopup extends Doc {
  isActive: boolean | null;
  startDate: string | null;
  endDate: string | null;
  quote: string | null;
  quoteSourceUrl: string | null;
  photo: StrapiMedia | null;
  name: string | null;
  designation: string | null;
}

/** Short, stable fingerprint of a string (djb2), for the "already seen" marker. */
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

async function loadWelcomePopup(locale: Locale): Promise<Loaded<WelcomePopup | null>> {
  "use cache";
  cacheTag("welcome-popup", "vc-message", `welcome-popup:${locale}`);
  cacheLife("max");

  return guarded(`welcome popup (${locale})`, async () => {
    const [popup, vc] = await Promise.all([
      localizedSingle<StrapiWelcomePopup>(
        "/welcome-popup",
        {
          "fields[0]": "isActive",
          "fields[1]": "startDate",
          "fields[2]": "endDate",
          "fields[3]": "quote",
          "fields[4]": "quoteSourceUrl",
          "fields[5]": "name",
          "fields[6]": "designation",
          ...populateImage("photo"),
        },
        locale,
      ),
      getVcMessage(locale),
    ]);
    const quote = popup?.quote?.trim();
    if (!popup || popup.isActive === false || !quote) return null;
    const name = popup.name?.trim() || vc?.name;
    if (!name) return null;
    const own = Boolean(popup.name?.trim());
    return {
      quote,
      quoteLang: VC_WORDS_LANG,
      sourceUrl: popup.quoteSourceUrl?.startsWith("https://") ? popup.quoteSourceUrl : (vc?.sourceUrl ?? null),
      photo: toImage(popup.photo, name) ?? vc?.photo ?? null,
      name,
      designation: (own ? popup.designation?.trim() : vc?.designation) || null,
      lang: own ? popup.lang : (vc?.lang ?? popup.lang),
      startDate: popup.startDate || null,
      endDate: popup.endDate || null,
      version: `${popup.documentId}:${hash([quote, popup.startDate, popup.endDate].join("|"))}`,
    };
  });
}

export const getWelcomePopup = (locale: Locale) => safely(`welcome popup (${locale})`, null, () => loadWelcomePopup(locale));
