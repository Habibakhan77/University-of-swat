import { Suspense } from "react";
import { MailCheck } from "lucide-react";
import { LinkForm } from "@/components/alerts/link-form";
import { AlertsCard, AlertsPage, privatePageMetadata } from "@/components/alerts/alerts-page";
import { tokenFrom } from "@/lib/alerts-model";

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
  return <LinkForm kind="confirm" token={tokenFrom(await searchParams)} />;
}
