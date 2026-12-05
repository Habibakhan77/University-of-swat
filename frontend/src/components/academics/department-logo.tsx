import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SiteImage } from "@/lib/strapi/site";
import { Container } from "@/components/ui/container";

/*
 * A department's own logo (Strapi: Department → logo) on its pages: small in the hero's top corner, and in a strip
 * above the site footer. Colours of the strip come from the department theme tokens (globals.css, `.dept-themed`).
 */

/** The logo on a soft white-to-silver disc with a light shadow, so it stands out on the green hero. */
export function HeroLogo({ logo }: { logo: SiteImage }) {
  return (
    <span className="grid size-16 place-items-center rounded-full bg-[radial-gradient(circle,#ffffff_58%,#dcdddb)] shadow-[0_6px_18px_rgb(0_0_0/0.28)] ring-1 ring-white/70 md:size-[6.5rem]">
      <Image
        src={logo.src}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        priority
        sizes="(min-width: 768px) 92px, 56px"
        className="size-14 md:size-[5.75rem]"
      />
    </span>
  );
}

interface DepartmentStripProps {
  logo: SiteImage;
  name: string;
  nameLang?: string;
  facultyName: string;
  facultyLang?: string;
  /** Section links of the department page, e.g. "Programs" → `${href}#programs`. */
  links: { href: string; label: string }[];
}

/** A small band with the department's logo just above the site footer, on the department's pages. */
export function DepartmentStrip({ logo, name, nameLang, facultyName, facultyLang, links }: DepartmentStripProps) {
  const t = useTranslations("department");
  return (
    <Container size="wide" className="pt-4 pb-8 sm:pb-10">
      <div className="flex flex-col gap-4 rounded-2xl border-b-[3px] border-(--dept-gold) bg-(--dept-hero-bg) px-5 py-4 text-(--dept-hero-fg) shadow-xs ring-1 ring-black/5 sm:flex-row sm:items-center sm:px-6 dark:ring-white/10">
        <div className="flex min-w-0 items-center gap-4">
          <Image src={logo.src} alt="" width={logo.width} height={logo.height} sizes="56px" className="size-14 shrink-0" />
          <div className="min-w-0">
            <p lang={nameLang} className="text-body font-semibold text-pretty">
              {name}
            </p>
            <p lang={facultyLang} className="text-body-sm text-(--dept-hero-muted)">
              {facultyName}
            </p>
          </div>
        </div>
        <nav aria-label={t("stripLabel")} className="sm:ms-auto">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-body-sm font-semibold">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="underline-offset-4 hover:text-(--dept-accent) hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Container>
  );
}
