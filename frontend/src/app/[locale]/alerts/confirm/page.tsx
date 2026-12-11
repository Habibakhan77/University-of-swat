import { Suspense } from "react";
import { MailCheck } from "lucide-react";
import { LinkForm } from "@/components/alerts/link-form";
import { AlertsCard, AlertsPage, privatePageMetadata } from "@/components/alerts/alerts-page";
import { tokenFrom } from "@/lib/alerts-model";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";
import { FormsDisabledNote } from "@/components/layout/forms-disabled-note";

export const generateMetadata = () => privatePageMetadata("confirm");

/** From the confirmation email: one button, then the alerts start. */
export default function ConfirmPage({ searchParams }: PageProps<"/[locale]/alerts/confirm">) {
  return (
    <AlertsPage subpage="confirm" icon={MailCheck}>
      <AlertsCard>
        <Suspense fallback={null}>
          <Confirm searchParams={searchParams} />
        </Suspense>
      </AlertsCard>
    </AlertsPage>
  );
}

async function Confirm({ searchParams }: Pick<PageProps<"/[locale]/alerts/confirm">, "searchParams">) {
  const token = tokenFrom(await searchParams);
  return SNAPSHOT_MODE ? <FormsDisabledNote /> : <LinkForm kind="confirm" token={token} />;
}
