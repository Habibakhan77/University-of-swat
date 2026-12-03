import { Bell, BellRing } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { alertsHref } from "@/lib/alerts-model";
import { Container } from "@/components/ui/container";

/** One-line invitation to sign up for email alerts, under the latest news. Stacks on phones, mirrors in Urdu. */
export function AlertsStrip({ labels }: { labels: { text: string; button: string } }) {
  return (
    // Much shorter than the other sections, so it overrides the reserved height in .home-below.
    <section aria-label={labels.button} className="[contain-intrinsic-size:auto_160px]!">
      <Container size="wide">
        <div className="flex flex-col items-start gap-5 rounded-3xl border border-maroon-200 border-s-4 border-s-accent bg-accent-soft p-5 dark:border-maroon-900 shadow-xs sm:flex-row sm:items-center sm:gap-6 sm:px-8 sm:py-6">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
            <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-fg">
              <BellRing className="size-6" />
            </span>
            <p className="text-body-lg font-semibold text-pretty text-fg [&:lang(ur)]:leading-[1.9]">{labels.text}</p>
          </div>
          <Link
            href={alertsHref}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-body-sm font-semibold text-primary-fg shadow-sm transition-colors hover:bg-primary-hover sm:w-auto"
          >
            <Bell aria-hidden className="size-4" />
            {labels.button}
          </Link>
        </div>
      </Container>
    </section>
  );
}
