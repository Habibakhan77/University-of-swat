"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { confirmAlerts, unsubscribeAlerts } from "@/app/[locale]/alerts/actions";
import type { LinkState } from "@/lib/alerts-model";
import { Button } from "@/components/ui/button";
import { AlertNotice } from "./alert-notice";

const INITIAL: LinkState = { status: "idle" };

/** One button for a private link from an email: confirm the subscription, or stop all alerts. */
export function LinkForm({ kind, token }: { kind: "confirm" | "unsubscribe"; token: string }) {
  const t = useTranslations("alerts");
  const [state, action, pending] = useActionState(kind === "confirm" ? confirmAlerts : unsubscribeAlerts, INITIAL);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  return (
    <div className="flex flex-col items-start gap-5">
      <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="w-full outline-none empty:hidden">
        {state.status === "done" ? (
          <AlertNotice tone="success" title={t(`${kind}.doneTitle`)}>
            {t(`${kind}.doneText`)}
          </AlertNotice>
        ) : state.status !== "idle" ? (
          <AlertNotice tone="danger" title={t(`status.${state.status}`)}>
            {state.status === "unknownLink" ? t("unknownLinkText") : t("tryAgain")}
          </AlertNotice>
        ) : null}
      </div>
      {state.status === "done" ? null : (
        <form action={action}>
          <input type="hidden" name="subscriber" value={token} />
          <Button type="submit" size="lg" variant={kind === "confirm" ? "primary" : "secondary"} loading={pending}>
            {pending ? t("working") : t(`${kind}.button`)}
          </Button>
        </form>
      )}
    </div>
  );
}
