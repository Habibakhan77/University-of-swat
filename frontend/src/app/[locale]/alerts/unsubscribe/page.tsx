import { Suspense } from "react";
import { BellOff } from "lucide-react";
import { LinkForm } from "@/components/alerts/link-form";
import { AlertsCard, AlertsPage, privatePageMetadata } from "@/components/alerts/alerts-page";
import { tokenFrom } from "@/lib/alerts-model";

export const generateMetadata = () => privatePageMetadata("unsubscribe");

/** From any alert email: one button stops all alerts and deletes the record. No login. */
export default function UnsubscribePage({ searchParams }: PageProps<"/[locale]/alerts/unsubscribe">) {
  return (
    <AlertsPage subpage="unsubscribe" icon={BellOff}>
      <AlertsCard>
        <Suspense fallback={null}>
          <Unsubscribe searchParams={searchParams} />
        </Suspense>
      </AlertsCard>
    </AlertsPage>
  );
}

async function Unsubscribe({ searchParams }: Pick<PageProps<"/[locale]/alerts/unsubscribe">, "searchParams">) {
  return <LinkForm kind="unsubscribe" token={tokenFrom(await searchParams)} />;
}
