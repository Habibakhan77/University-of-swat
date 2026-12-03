"use client";

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, BellRing, Save } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { subscribe, updateAlerts } from "@/app/[locale]/alerts/actions";
import { getContactToken } from "@/app/[locale]/contact/actions";
import {
  ALERT_CATEGORIES,
  ALERT_LIMITS,
  EMPTY_ALERT,
  readAlertForm,
  validateAlert,
  type AlertErrors,
  type AlertField,
  type AlertFormState,
  type AlertValues,
} from "@/lib/alerts-model";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { AlertNotice } from "./alert-notice";

const control =
  "h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-body-sm text-fg shadow-xs transition-colors outline-none placeholder:text-fg-subtle hover:border-fg-subtle focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/40";
const checkbox = "mt-0.5 size-5 shrink-0 accent-(--primary) focus-visible:ring-2 focus-visible:ring-ring";

/** Fields in page order: the first wrong one gets the focus. */
const ORDER: AlertField[] = ["name", "email", "phone", "categories", "department", "consent"];

export interface DepartmentOption {
  slug: string;
  name: string;
  lang?: string;
}

interface AlertsFormProps {
  departments: DepartmentOption[];
  /** Set on the "manage my alerts" page: the private token and the saved choices. */
  manage?: { token: string; values: AlertValues };
}

/**
 * Sign-up form, and the same fields for changing choices later. Works without JavaScript for the manage
 * form; the sign-up form needs its signed token (the contact form's spam check), fetched on screen.
 */
export function AlertsForm({ departments, manage }: AlertsFormProps) {
  const t = useTranslations("alerts");
  const locale = useLocale();
  const managing = Boolean(manage);
  const initial: AlertFormState = { status: "idle", errors: {}, values: manage?.values ?? EMPTY_ALERT };
  const [state, action, pending] = useActionState(managing ? updateAlerts : subscribe, initial);
  const [token, setToken] = useState("");
  const [errors, setErrors] = useState<AlertErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (managing) return;
    let live = true;
    getContactToken()
      .then((value) => live && setToken(value ?? ""))
      .catch(() => live && setToken(""));
    return () => {
      live = false;
    };
  }, [state, managing]);

  // A new answer from the server replaces the errors checked in the browser.
  const [answered, setAnswered] = useState(state);
  if (answered !== state) {
    setAnswered(state);
    setErrors(state.errors);
  }

  // Move focus to the result so keyboard and screen-reader users hear it.
  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  const recheck = (field: AlertField) => {
    if (!formRef.current) return;
    const all = validateAlert(readAlertForm(new FormData(formRef.current)), managing);
    setErrors((prev) => ({ ...prev, [field]: all[field] }));
  };

  const errorId = (field: AlertField) => `${id}-${field}-error`;
  const errorProps = (field: AlertField) => ({
    "aria-invalid": errors[field] ? (true as const) : undefined,
    "aria-describedby": errors[field] ? errorId(field) : undefined,
  });
  const error = (field: AlertField) => {
    const code = errors[field];
    return code ? (
      <p id={errorId(field)} className="flex items-center gap-1.5 text-caption font-medium text-danger">
        <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
        {t(`errors.${code}`)}
      </p>
    ) : null;
  };
  const { values } = state;

  if (state.status === "done" && !managing) {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="outline-none">
        <AlertNotice tone="success" title={t("checkEmailTitle")}>
          {t("checkEmailText")}
        </AlertNotice>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      onSubmit={(e) => {
        const all = validateAlert(readAlertForm(new FormData(e.currentTarget)), managing);
        setErrors(all);
        const first = ORDER.find((f) => all[f]);
        if (first) {
          e.preventDefault();
          e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        }
      }}
      className="flex flex-col gap-6"
    >
      <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="outline-none empty:hidden">
        {state.status === "done" ? (
          <AlertNotice tone="success" title={t("savedTitle")}>
            {t("savedText")}
          </AlertNotice>
        ) : state.status !== "idle" ? (
          <AlertNotice tone="danger" title={t(`status.${state.status}`)}>
            {state.status === "invalid" ? t("fixFields") : t("tryAgain")}
          </AlertNotice>
        ) : null}
      </div>

      <input type="hidden" name="language" value={locale} />
      {manage ? (
        <input type="hidden" name="subscriber" value={manage.token} />
      ) : (
        <>
          <input type="hidden" name="token" value={token} />
          {/* Honeypot: hidden from people and screen readers, filled in by bots. */}
          <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
        </>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${id}-name`} label={t("name")} required error={error("name")}>
          <input id={`${id}-name`} name="name" type="text" autoComplete="name" required maxLength={ALERT_LIMITS.name} defaultValue={values.name} onBlur={() => recheck("name")} {...errorProps("name")} className={control} />
        </Field>
        {managing ? null : (
          <Field id={`${id}-email`} label={t("email")} required error={error("email")}>
            <input id={`${id}-email`} name="email" type="email" dir="ltr" autoComplete="email" inputMode="email" required maxLength={ALERT_LIMITS.email} defaultValue={values.email} onBlur={() => recheck("email")} {...errorProps("email")} className={cn(control, "rtl:text-right")} />
          </Field>
        )}
        <Field id={`${id}-phone`} label={t("phone")} hint={t("optional")} error={error("phone")}>
          <input id={`${id}-phone`} name="phone" type="tel" dir="ltr" autoComplete="tel" inputMode="tel" maxLength={ALERT_LIMITS.phone} defaultValue={values.phone} onBlur={() => recheck("phone")} {...errorProps("phone")} className={cn(control, "rtl:text-right")} />
          <p className="text-caption text-fg-subtle">{t("smsSoon")}</p>
        </Field>
        <Field id={`${id}-department`} label={t("department")} hint={t("optional")} error={error("department")}>
          {/* The key redraws the list when the server sends back a choice (React resets selects after an action). */}
          <select key={values.department} id={`${id}-department`} name="department" defaultValue={values.department} onChange={() => recheck("department")} {...errorProps("department")} className={control}>
            <option value="">{t("noDepartment")}</option>
            {departments.map((d) => (
              <option key={d.slug} value={d.slug} lang={d.lang}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3" aria-describedby={errors.categories ? errorId("categories") : undefined}>
        <legend className="mb-3 text-body-sm font-semibold text-fg">
          {t("chooseAlerts")}
          <span aria-hidden className="ms-0.5 text-danger">
            *
          </span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ALERT_CATEGORIES.map((c) => (
            <label key={c} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-body-sm text-fg hover:border-line-strong">
              <input type="checkbox" name="categories" value={c} defaultChecked={values.categories.includes(c)} onChange={() => { recheck("categories"); recheck("department"); }} className={checkbox} />
              {t(`categories.${c}`)}
            </label>
          ))}
        </div>
        {error("categories")}
      </fieldset>

      {managing ? null : (
        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-3 text-body-sm text-fg">
            <input type="checkbox" name="consent" value="yes" required defaultChecked={values.consent} onChange={() => recheck("consent")} {...errorProps("consent")} className={checkbox} />
            <span>
              {t("consent")}
              <span aria-hidden className="ms-0.5 text-danger">
                *
              </span>
            </span>
          </label>
          {error("consent")}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" loading={pending} leadingIcon={managing ? <Save aria-hidden /> : <BellRing aria-hidden />}>
          {pending ? t("working") : managing ? t("save") : t("subscribe")}
        </Button>
        <p className="text-body-sm text-fg-subtle">{t("requiredNote")}</p>
      </div>
    </form>
  );
}

function Field({ id, label, required = false, hint, error, children }: { id: string; label: string; required?: boolean; hint?: string; error: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-body-sm font-semibold text-fg">
        {label}
        {required ? (
          <span aria-hidden className="ms-0.5 text-danger">
            *
          </span>
        ) : null}
        {hint ? <span className="ms-1.5 font-normal text-fg-subtle">({hint})</span> : null}
      </label>
      {children}
      {error}
    </div>
  );
}
