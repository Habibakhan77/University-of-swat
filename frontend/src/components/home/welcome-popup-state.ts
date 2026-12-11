/** Shared by the welcome popup and its lazy loader (kept tiny: the loader ships with the homepage). */
export const WELCOME_STORAGE_KEY = "uswat-welcome-seen";

/** Today in the visitor's time zone, as YYYY-MM-DD (Strapi dates are plain dates). */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Whether today falls inside the popup's optional start/end dates. */
export function welcomeDue(startDate: string | null, endDate: string | null): boolean {
  const day = today();
  return (!startDate || day >= startDate) && (!endDate || day <= endDate);
}
