import "server-only";
import { contactSecret } from "@/lib/contact-form";
import { ALERT_CATEGORIES, type AlertCategory } from "@/lib/alerts-model";
import { strapiPostJson } from "./client";

/** Calls one of Strapi's alert endpoints with the shared secret. Returns the HTTP status and the answer. */
export async function callAlerts(
  endpoint: "subscribe" | "confirm" | "view" | "update" | "unsubscribe",
  body: Record<string, unknown>,
): Promise<{ status: number; data: unknown }> {
  const secret = contactSecret();
  if (!secret) return { status: 503, data: null };
  return strapiPostJson(`/alerts/${endpoint}`, body, { "x-contact-secret": secret });
}

export interface Subscription {
  name: string;
  email: string;
  phone: string;
  department: string;
  categories: AlertCategory[];
}

/** "n***@example.com": enough to recognise your own address, not enough to learn someone else's. */
const maskEmail = (email: string) => email.replace(/^(.)[^@]*/, "$1***");

/** The choices behind a private link, or why they can't be shown. Never cached. */
export async function getSubscription(token: string): Promise<Subscription | "unknownLink" | "error"> {
  try {
    const { status, data } = await callAlerts("view", { token });
    if (status === 404) return "unknownLink";
    if (status !== 200) return "error";
    const raw = (data as { data?: Partial<Record<keyof Subscription, unknown>> } | null)?.data;
    if (!raw) return "error";
    const str = (value: unknown) => (typeof value === "string" ? value : "");
    const chosen: unknown[] = Array.isArray(raw.categories) ? raw.categories : [];
    return {
      name: str(raw.name),
      email: maskEmail(str(raw.email)),
      phone: str(raw.phone),
      department: str(raw.department),
      categories: ALERT_CATEGORIES.filter((c) => chosen.includes(c)),
    };
  } catch (error) {
    console.error("[alerts] Strapi unavailable:", error instanceof Error ? error.message : error);
    return "error";
  }
}
