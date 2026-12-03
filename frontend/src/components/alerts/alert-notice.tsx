import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

/** A result message: something worked, or something needs attention. */
export function AlertNotice({ tone, title, children }: { tone: "success" | "danger"; title: string; children?: ReactNode }) {
  const Icon = tone === "success" ? CheckCircle2 : AlertTriangle;
  return (
    <div className={cn("flex gap-3 rounded-xl px-4 py-3", tone === "success" ? "bg-success-soft text-success-soft-fg" : "bg-danger-soft text-danger-soft-fg")}>
      <Icon aria-hidden className="size-5 shrink-0" />
      <div>
        <p className="text-body-sm font-semibold">{title}</p>
        {children ? <p className="text-body-sm">{children}</p> : null}
      </div>
    </div>
  );
}
