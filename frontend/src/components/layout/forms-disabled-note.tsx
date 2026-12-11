import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";

/**
 * Snapshot mode only (docs/PREVIEW.md): shown in place of a form. The preview has no Strapi behind it, so
 * nothing could be stored or sent.
 */
export async function FormsDisabledNote() {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "common" });
  return (
    <div role="note" className="flex gap-3 rounded-xl bg-info-soft px-4 py-3 text-info-soft-fg">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-1">
        <p className="text-body-sm font-semibold">{t("formsDisabledTitle")}</p>
        <p className="text-body-sm">{t("formsDisabledText")}</p>
      </div>
    </div>
  );
}
