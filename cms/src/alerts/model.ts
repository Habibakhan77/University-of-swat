/* What an alert is: categories and shapes, shared by the subscribe endpoints and the sender. */

export const SUBSCRIBER = 'api::subscriber.subscriber';
export const ALERT_LOG = 'api::alert-log.alert-log';
export const POST = 'api::post.post';
export const DEPARTMENT = 'api::department.department';

/** Post → alertCategory values (besides "none") and the subscriber checkbox each one belongs to. */
export const CATEGORIES = [
  { key: 'admissions', field: 'admissions', en: 'Admissions & dates', ur: 'داخلے اور تاریخیں' },
  { key: 'merit_lists', field: 'meritLists', en: 'Merit lists', ur: 'میرٹ لسٹیں' },
  { key: 'exams', field: 'exams', en: 'Exams & results', ur: 'امتحانات اور نتائج' },
  { key: 'closures', field: 'closures', en: 'University closures / emergencies', ur: 'جامعہ کی بندش / ہنگامی صورتحال' },
  { key: 'department', field: 'departmentNews', en: "My department's news", ur: 'میرے شعبے کی خبریں' },
] as const;

export type Category = (typeof CATEGORIES)[number];
export type PreferenceField = Category['field'];
export type Language = 'en' | 'ur';

export const findCategory = (key: unknown): Category | undefined => CATEGORIES.find((c) => c.key === key);

export interface Subscriber {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  subscription: 'pending' | 'confirmed';
  department: string | null;
  departmentId: string | null;
  admissions: boolean;
  meritLists: boolean;
  exams: boolean;
  closures: boolean;
  departmentNews: boolean;
  language: Language;
  consentAt: string;
  lastEmailAt: string | null;
  token: string;
}

export interface Message {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Link for mail apps' own "unsubscribe" button. */
  unsubscribeUrl?: string;
}

/** A message kept in the Alert log when no SMTP server is set. */
export interface PreviewMessage {
  to: string;
  subject: string;
  text: string;
}

export interface LogRow {
  id: number;
  notice: string;
  kind: 'alert' | 'subscription';
  category: string;
  department: string | null;
  recipients: number;
  deliveryStatus: string;
  sentAt: string;
  messages: PreviewMessage[] | null;
}

export const STATUS = {
  sending: 'sending',
  sent: 'sent',
  preview: 'preview (not sent)',
  failed: 'failed',
  nobody: 'no subscribers',
  interrupted: 'interrupted (server restarted)',
} as const;
