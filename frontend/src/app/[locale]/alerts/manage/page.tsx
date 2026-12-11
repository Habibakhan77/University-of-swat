import { Suspense } from "react";
import { Settings2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";
import { FormsDisabledNote } from "@/components/layout/forms-disabled-note";
import { tokenFrom } from "@/lib/alerts-model";
import { getSubscription } from "@/lib/strapi/alerts";
import { AlertNotice } from "@/components/alerts/alert-notice";
import { AlertsForm } from "@/components/alerts/alerts-form";
import { AlertsCard, AlertsPage, getDepartmentOptions, privatePageMetadata } from "@/components/alerts/alerts-page";
import { LinkForm } from "@/components/alerts/link-form";

export const generateMetadata = () => privatePageMetadata("manage");

/** Change or stop alerts; the private token in the link stands in for a login. */
export default function ManagePage({ searchParams }: PageProps<"/[locale]/alerts/manage">) {
  return (
    <AlertsPage subpage="manage" icon={Settings2}>
      <AlertsCard>
        <Suspense fallback={null}>
          <Manage searchParams={searchParams} />
        </Suspense>
      </AlertsCard>
    </AlertsPage>
  );
}

async function Manage({ searchParams }: Pick<PageProps<"/[locale]/alerts/manage">, "searchParams">) {
  const token = tokenFrom(await searchParams);
  if (SNAPSHOT_MODE) return <FormsDisabledNote />;
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "alerts" });
  const subscription = token ? await getSubscription(token) : "unknownLink";
  if (typeof subscription === "string") {
    return (
      <AlertNotice tone="danger" title={t(`status.${subscription}`)}>
        {subscription === "unknownLink" ? t("unknownLinkText") : t("tryAgain")}
      </AlertNotice>
    );
  }
  const departments = await getDepartmentOptions(locale);
  return (
    <div className="flex flex-col gap-8">
      <p className="text-body text-fg-muted">
        {t("manage.for")}{" "}
        <bdi dir="ltr" lang="en" className="font-semibold text-fg">
          {subscription.email}
        </bdi>
      </p>
      <AlertsForm departments={departments} manage={{ token, values: { ...subscription, email: "", consent: true } }} />
      <section aria-labelledby="stop" className="flex flex-col gap-4 border-t border-line pt-8">
        <h2 id="stop" className="text-heading-md text-fg">
          {t("unsubscribe.title")}
        </h2>
        <p className="text-body-sm text-fg-muted">{t("unsubscribe.intro")}</p>
        <LinkForm kind="unsubscribe" token={token} />
      </section>
    </div>
  );
}
