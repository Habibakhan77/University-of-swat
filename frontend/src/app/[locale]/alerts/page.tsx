import type { Metadata } from "next";
import { BellRing, MailCheck, MessageSquare } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";
import { FormsDisabledNote } from "@/components/layout/forms-disabled-note";
import { alertsHref } from "@/lib/alerts-model";
import { pageMetadata } from "@/lib/seo";
import { academicIndexLoaded } from "@/lib/strapi/academics";
import { AlertsForm } from "@/components/alerts/alerts-form";
import { AlertsPage, getDepartmentOptions } from "@/components/alerts/alerts-page";
import { ContentStatusNote } from "@/components/layout/content-status-note";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "alerts" });
  return pageMetadata({ locale, path: alertsHref, title: t("title"), description: t("intro") });
}

/** Sign up for alerts: how it works beside the form. */
export default async function SubscribePage() {
  const locale = await resolveLocale();
  const [t, departments] = await Promise.all([getTranslations({ locale, namespace: "alerts" }), getDepartmentOptions(locale)]);
  const steps = [
    { icon: MessageSquare, text: t("steps.choose") },
    { icon: MailCheck, text: t("steps.confirm") },
    { icon: BellRing, text: t("steps.receive") },
  ];
  return (
    <AlertsPage>
      <ContentStatusNote locale={locale} loaded={() => academicIndexLoaded(locale)} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
        <section aria-labelledby="how" className="flex flex-col gap-5 lg:sticky lg:top-32 lg:self-start">
          <h2 id="how" className="text-heading-lg text-fg">
            {t("howTitle")}
          </h2>
          <ol className="flex flex-col gap-4">
            {steps.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-4">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-fg">
                  <Icon className="size-5" />
                </span>
                <p className="pt-2 text-body text-fg-muted">{text}</p>
              </li>
            ))}
          </ol>
          <p className="text-body-sm text-fg-subtle">{t("privacy")}</p>
        </section>
        <section aria-labelledby="sign-up" className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-8">
          <h2 id="sign-up" className="mb-6 text-heading-md text-fg">
            {t("formTitle")}
          </h2>
          {SNAPSHOT_MODE ? <FormsDisabledNote /> : <AlertsForm departments={departments} />}
        </section>
      </div>
    </AlertsPage>
  );
}
