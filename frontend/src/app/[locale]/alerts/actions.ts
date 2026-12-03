"use server";

import { headers } from "next/headers";
import { allowSubmission, checkToken } from "@/lib/contact-form";
import { EMPTY_ALERT, readAlertForm, validateAlert, type AlertFormState, type LinkState } from "@/lib/alerts-model";
import { callAlerts } from "@/lib/strapi/alerts";

/** One visitor's key for the rate limit, kept apart from the contact form's. */
async function visitorKey(kind: string): Promise<string> {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return `alerts-${kind}:${ip}`;
}

const readText = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const language = (form: FormData) => (readText(form, "language") === "ur" ? "ur" : "en");

/** Sign-up. Strapi stores it as "pending" and emails a confirmation link. */
export async function subscribe(_prev: AlertFormState, form: FormData): Promise<AlertFormState> {
  // Honeypot: people never see this field; bots fill it. Pretend success and store nothing.
  if (readText(form, "website")) return { status: "done", errors: {}, values: EMPTY_ALERT };

  const values = readAlertForm(form);
  const errors = validateAlert(values, false);
  if (Object.keys(errors).length) return { status: "invalid", errors, values };

  const token = checkToken(readText(form, "token"));
  if (token === "tooFast" || token === "invalid") return { status: "tooFast", errors: {}, values };
  if (token === "expired") return { status: "expired", errors: {}, values };
  if (!allowSubmission(await visitorKey("subscribe"))) return { status: "rateLimited", errors: {}, values };

  try {
    const { status } = await callAlerts("subscribe", { ...values, language: language(form) });
    if (status === 201) return { status: "done", errors: {}, values: EMPTY_ALERT };
    if (status === 400) return { status: "invalid", errors: {}, values };
    console.error(`[alerts] Strapi refused the sign-up (${status})`);
    return { status: status === 503 || status === 403 ? "unavailable" : "error", errors: {}, values };
  } catch (error) {
    console.error("[alerts] Strapi unavailable:", error instanceof Error ? error.message : error);
    return { status: "error", errors: {}, values };
  }
}

/** Saves changed choices; the private token stands in for a login. */
export async function updateAlerts(_prev: AlertFormState, form: FormData): Promise<AlertFormState> {
  const values = readAlertForm(form);
  const errors = validateAlert(values, true);
  if (Object.keys(errors).length) return { status: "invalid", errors, values };
  if (!allowSubmission(await visitorKey("link"), undefined, 20)) return { status: "rateLimited", errors: {}, values };
  try {
    const { name, phone, department, categories } = values;
    const { status } = await callAlerts("update", {
      token: readText(form, "subscriber"),
      name,
      phone,
      department,
      categories,
      language: language(form),
    });
    if (status === 200) return { status: "done", errors: {}, values };
    if (status === 400) return { status: "invalid", errors: {}, values };
    return { status: status === 404 ? "unknownLink" : "error", errors: {}, values };
  } catch (error) {
    console.error("[alerts] Strapi unavailable:", error instanceof Error ? error.message : error);
    return { status: "error", errors: {}, values };
  }
}

async function followLink(endpoint: "confirm" | "unsubscribe", form: FormData): Promise<LinkState> {
  if (!allowSubmission(await visitorKey("link"), undefined, 20)) return { status: "rateLimited" };
  try {
    const { status } = await callAlerts(endpoint, { token: readText(form, "subscriber") });
    if (status === 200) return { status: "done" };
    return { status: status === 404 ? "unknownLink" : "error" };
  } catch (error) {
    console.error("[alerts] Strapi unavailable:", error instanceof Error ? error.message : error);
    return { status: "error" };
  }
}

/** Buttons, not plain links: mail scanners that open every link in an email must not confirm or unsubscribe anyone. */
export async function confirmAlerts(_prev: LinkState, form: FormData): Promise<LinkState> {
  return followLink("confirm", form);
}

export async function unsubscribeAlerts(_prev: LinkState, form: FormData): Promise<LinkState> {
  return followLink("unsubscribe", form);
}
