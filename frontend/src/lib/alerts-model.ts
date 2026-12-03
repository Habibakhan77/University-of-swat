/* Alerts: fields, limits and validation, shared by the forms (instant feedback) and the Server Actions. */

export const alertsHref = "/alerts";

/** Same keys as the alert category of a post in Strapi (cms/src/alerts/model.ts). */
export const ALERT_CATEGORIES = ["admissions", "merit_lists", "exams", "closures", "department"] as const;
export type AlertCategory = (typeof ALERT_CATEGORIES)[number];

/** Same limits as the Strapi schema and controller. */
export const ALERT_LIMITS = { name: 120, email: 254, phone: 30 } as const;

export interface AlertValues {
  name: string;
  email: string;
  phone: string;
  /** Department slug, or "". */
  department: string;
  categories: AlertCategory[];
  consent: boolean;
}

export type AlertField = keyof AlertValues;
export type AlertError = "required" | "invalid" | "chooseOne" | "chooseDepartment" | "consent";
export type AlertErrors = Partial<Record<AlertField, AlertError>>;
export type AlertStatus = "idle" | "invalid" | "done" | "tooFast" | "expired" | "rateLimited" | "unavailable" | "unknownLink" | "error";

export interface AlertFormState {
  status: AlertStatus;
  errors: AlertErrors;
  /** What the visitor typed, so nothing is lost when the server rejects it. */
  values: AlertValues;
}

/** Answer of the confirm and unsubscribe buttons. */
export interface LinkState {
  status: "idle" | "done" | "unknownLink" | "rateLimited" | "error";
}

export const EMPTY_ALERT: AlertValues = { name: "", email: "", phone: "", department: "", categories: [], consent: false };

const EMAIL = /^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;]{2,}$/;
const PHONE = /^[+\d][\d\s()-]{5,29}$/;
const LINK = /:\/\/|www\.|[<>\r\n]/i;

/** Reads either form. The manage form has no email or consent field. */
export function readAlertForm(form: FormData): AlertValues {
  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const chosen = form.getAll("categories");
  return {
    name: read("name"),
    email: read("email"),
    phone: read("phone"),
    department: read("department"),
    categories: ALERT_CATEGORIES.filter((c) => chosen.includes(c)),
    consent: form.get("consent") === "yes",
  };
}

/** The private token in an email link. */
export function tokenFrom(params: Record<string, string | string[] | undefined>): string {
  return typeof params.token === "string" ? params.token : "";
}

/** `managing`: the person changes their choices, so the email and consent are already known. */
export function validateAlert(values: AlertValues, managing: boolean): AlertErrors {
  const errors: AlertErrors = {};
  if (!values.name) errors.name = "required";
  else if (values.name.length > ALERT_LIMITS.name || LINK.test(values.name)) errors.name = "invalid";
  if (!managing) {
    if (!values.email) errors.email = "required";
    else if (values.email.length > ALERT_LIMITS.email || !EMAIL.test(values.email)) errors.email = "invalid";
    if (!values.consent) errors.consent = "consent";
  }
  if (values.phone && !PHONE.test(values.phone)) errors.phone = "invalid";
  if (!values.categories.length) errors.categories = "chooseOne";
  if (values.categories.includes("department") && !values.department) errors.department = "chooseDepartment";
  return errors;
}
