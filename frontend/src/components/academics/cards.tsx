import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, BookOpenCheck, Clock, GraduationCap, Mail, Phone, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  langAttr,
  levelGroupOf,
  memberHref,
  type DepartmentSummary,
  type FacultyMember,
  type Localized,
  type ProgramSummary,
} from "@/lib/strapi/academics-model";
import { SmartLink } from "@/components/layout/smart-link";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardFooter, CardLink, CardMeta, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { Initials } from "@/components/ui/initials";

/* Cards shared by the faculty, department, programs and directory pages. Safe in Client Components. */

export function DepartmentCard({ department, headingLevel = "h3" }: { department: DepartmentSummary; headingLevel?: "h2" | "h3" }) {
  const t = useTranslations("academics");
  const locale = useLocale();
  return (
    <Card interactive className="h-full border-t-4 border-t-fac">
      <CardBody>
        <CardTitle as={headingLevel} size="md" lang={langAttr(department.name, locale)}>
          <CardLink href={department.href}>{department.name.value}</CardLink>
        </CardTitle>
        {department.summary ? (
          <CardDescription lang={langAttr(department.summary, locale)}>{department.summary.value}</CardDescription>
        ) : null}
      </CardBody>
      <CardFooter className="flex-wrap justify-between gap-y-1">
        <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
          {/* Counts only once there is something to count: no "No programs yet" on a card. */}
          {department.programCount ? (
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap aria-hidden className="size-4 text-fac" />
              {t("programsCount", { count: department.programCount })}
            </span>
          ) : null}
          {department.memberCount ? (
            <span className="inline-flex items-center gap-1.5">
              <Users aria-hidden className="size-4 text-fac" />
              {t("membersCount", { count: department.memberCount })}
            </span>
          ) : null}
        </span>
        <ArrowRight
          aria-hidden
          className="size-4 text-fac transition-transform duration-300 group-hover/card:translate-x-1 rtl:-scale-x-100 rtl:group-hover/card:-translate-x-1"
        />
      </CardFooter>
    </Card>
  );
}

const groupTone = { undergraduate: "primary", postgraduate: "secondary", doctoral: "accent", short: "neutral" } as const;

export function ProgramCard({
  program,
  departmentName,
  headingLevel = "h3",
  compare,
}: {
  program: ProgramSummary;
  /** Shown on cross-department lists (All programs). */
  departmentName?: Localized<string> | null;
  headingLevel?: "h2" | "h3" | "h4";
  /** The "Compare" checkbox (program finder), drawn above the card's full-card link. */
  compare?: ReactNode;
}) {
  const t = useTranslations("academics");
  const locale = useLocale();
  return (
    <Card interactive className="h-full">
      <CardBody className="gap-2.5">
        <CardMeta>
          <Badge tone={groupTone[levelGroupOf(program.level)]} size="sm">
            {t(`levels.${program.level}`)}
          </Badge>
          {program.isAdmissionOpen ? (
            <Badge tone="success" size="sm" dot pulse>
              {t("admissionsOpen")}
            </Badge>
          ) : null}
          {compare ? <span className="ms-auto">{compare}</span> : null}
        </CardMeta>
        <CardTitle as={headingLevel} size="sm" lang={langAttr(program.name, locale)}>
          <CardLink href={program.href}>{program.name.value}</CardLink>
        </CardTitle>
        {departmentName ? (
          <p className="text-body-sm text-fg-subtle" lang={langAttr(departmentName, locale)}>
            {departmentName.value}
          </p>
        ) : null}
      </CardBody>
      {/* Facts when Strapi has them, then "View program". The title link covers the whole card. */}
      <CardFooter className="flex-wrap gap-x-4 gap-y-1 py-3 text-caption">
        {program.durationYears ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden className="size-3.5 text-fac" />
            {t("duration", { years: program.durationYears })}
          </span>
        ) : null}
        {program.creditHours ? (
          <span className="inline-flex items-center gap-1.5">
            <BookOpenCheck aria-hidden className="size-3.5 text-fac" />
            {t("creditHours", { count: program.creditHours })}
          </span>
        ) : null}
        <span aria-hidden className="ms-auto inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac">
          {t("viewProgram")}
          <ArrowRight className="size-4 transition-transform duration-300 group-hover/card:translate-x-1 rtl:-scale-x-100 rtl:group-hover/card:-translate-x-1" />
        </span>
      </CardFooter>
    </Card>
  );
}

interface PersonCardProps {
  member: FacultyMember;
  /** Department name, shown in the directory (not on the department's own page). */
  department?: { name: Localized<string>; href: string } | null;
  headingLevel?: "h2" | "h3" | "h4";
  /** Tint the head of department card (on the department page; not in long directory lists). */
  highlightHead?: boolean;
  /** The head of department, first and full width on the department page: a larger photo and name. */
  featured?: boolean;
  /**
   * Department pages: photo, name, designation and email only, in a tighter card. Degrees, phone and research
   * profiles stay on the member's profile page.
   */
  brief?: boolean;
  className?: string;
}

/**
 * A faculty member. Placeholder entries (Strapi: Faculty Member → isPlaceholder) carry a visible
 * "Placeholder" badge and a neutral silhouette instead of a stock photo, so nobody mistakes them for
 * real staff.
 */
export function PersonCard({ member, department, headingLevel: Heading = "h3", highlightHead = true, featured = false, brief = false, className }: PersonCardProps) {
  const t = useTranslations("academics");
  const locale = useLocale();
  const nameLang = langAttr(member.name, locale);
  return (
    <article
      className={cn(
        "group/card relative isolate flex h-full gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs transition-[border-color,box-shadow,translate] duration-300 ease-out-expo hover:-translate-y-1 hover:border-fac hover:shadow-lg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-canvas motion-reduce:hover:translate-y-0 sm:p-5",
        highlightHead && member.isHead && "border-transparent bg-fac-soft",
        featured && "gap-5 sm:p-6",
        brief && !featured && "items-center sm:p-4",
        className,
      )}
    >
      <div className={cn("relative shrink-0 overflow-hidden rounded-xl bg-fac-soft", featured ? "size-24 sm:size-32" : brief ? "size-16" : "size-18 sm:size-20")}>
        {member.photo ? (
          <Image src={member.photo.src} alt={member.photo.alt || member.name.value} fill sizes={featured ? "128px" : "80px"} className="object-cover" />
        ) : (
          <Initials name={member.name.value} lang={member.name.lang} className={cn("text-fac", featured ? "text-3xl sm:text-4xl" : "text-xl")} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {member.isPlaceholder ? (
            <Badge tone="warning" size="sm" uppercase title={t("placeholderHint")}>
              {t("placeholder")}
              <span className="sr-only">: {t("placeholderHint")}</span>
            </Badge>
          ) : null}
          {member.isHead ? (
            <Badge tone="primary" size="sm">
              {t("head")}
            </Badge>
          ) : null}
        </div>
        {/* English names on the Urdu page align right like the rest of the card (they read left to right). */}
        <Heading className={cn(featured ? "text-heading-md" : "text-heading-sm", "text-pretty text-fg rtl:text-right")} lang={nameLang}>
          {/* The whole card opens the profile; the department and contact links sit above that hit area. */}
          <CardLink href={memberHref(member.slug)} className="group-hover/card:text-fac focus-visible:underline">
            {member.name.value}
          </CardLink>
        </Heading>
        <p className="text-body-sm font-medium text-fac">
          {/* English: the title as the department publishes it; Urdu: the translated designation. */}
          {locale === "en" && member.designationTitle ? member.designationTitle : t(`designations.${member.designation}`)}
          {member.additionalRole ? (
            <span lang={langAttr(member.additionalRole, locale)}> · {member.additionalRole.value}</span>
          ) : null}
        </p>
        {!brief && (member.specialization || member.qualification) ? (
          <p className="text-body-sm text-fg-muted">
            {member.specialization ? <span lang={langAttr(member.specialization, locale)}>{member.specialization.value}</span> : null}
            {member.specialization && member.qualification ? " · " : null}
            {member.qualification ? <span lang={langAttr(member.qualification, locale)}>{member.qualification.value}</span> : null}
          </p>
        ) : null}
        {department ? (
          <SmartLink
            href={department.href}
            external={false}
            lang={langAttr(department.name, locale)}
            className="relative z-20 w-fit text-body-sm text-fg-subtle underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center decoration-line-strong underline-offset-3 hover:text-primary-text hover:decoration-primary-text"
          >
            {department.name.value}
          </SmartLink>
        ) : null}
        {brief ? (
          member.email ? (
            <a
              href={`mailto:${member.email}`}
              className="relative z-20 inline-flex max-w-full min-w-0 items-center gap-1.5 self-start text-body-sm text-primary-text hover:underline"
              dir="ltr"
            >
              <Mail aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">{member.email}</span>
            </a>
          ) : null
        ) : member.email || member.phone || member.scholarUrl || member.orcidUrl ? (
          <ul className="relative z-20 mt-1.5 flex w-fit flex-wrap gap-x-4 gap-y-1 text-body-sm">
            {member.email ? (
              <li>
                <a href={`mailto:${member.email}`} className="inline-flex items-center gap-1.5 text-primary-text hover:underline" dir="ltr">
                  <Mail aria-hidden className="size-3.5" />
                  {member.email}
                </a>
              </li>
            ) : null}
            {member.phone ? (
              <li>
                <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-primary-text hover:underline" dir="ltr">
                  <Phone aria-hidden className="size-3.5" />
                  {member.phone}
                </a>
              </li>
            ) : null}
            {member.scholarUrl ? (
              <li>
                <SmartLink href={member.scholarUrl} external className="text-primary-text hover:underline">
                  {t("scholar")}
                </SmartLink>
              </li>
            ) : null}
            {member.orcidUrl ? (
              <li>
                <SmartLink href={member.orcidUrl} external className="text-primary-text hover:underline">
                  {t("orcid")}
                </SmartLink>
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
