import type { Core } from '@strapi/strapi';
import { emailIsOn, sendEmail } from './mailer';
import { alertMessage, alertSms, type Notice, type NoticeText } from './messages';
import {
  ALERT_LOG,
  POST,
  STATUS,
  SUBSCRIBER,
  findCategory,
  type Category,
  type Message,
  type PreviewMessage,
  type Subscriber,
} from './model';
import { smsProvider } from './sms';

/*
 * Subscribers and log rows are written with strapi.db.query, not the document service: the document service
 * announces every write to webhooks, and personal data has no business there.
 */

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
const preview = ({ to, subject, text }: Message): PreviewMessage => ({ to, subject, text });

/** A confirmation (or "already subscribed") email. Without SMTP it is kept in the Alert log as a preview. */
export async function deliverSubscriptionEmail(strapi: Core.Strapi, message: Message): Promise<void> {
  const log = (deliveryStatus: string, messages: PreviewMessage[] | null) =>
    strapi.db.query(ALERT_LOG).create({
      data: { notice: message.subject, kind: 'subscription', category: 'subscription', recipients: deliveryStatus === STATUS.failed ? 0 : 1, deliveryStatus, sentAt: new Date(), messages },
    });
  if (!emailIsOn()) {
    await log(STATUS.preview, [preview(message)]);
    return;
  }
  try {
    await sendEmail(message);
  } catch (error) {
    strapi.log.error(`[alerts] subscription email failed: ${errorText(error)}`);
    await log(STATUS.failed, null);
  }
}

interface PostRow {
  locale: string;
  slug: string;
  title: string;
  excerpt: string | null;
  alertCategory: string | null;
  department: { documentId: string; name: string } | null;
}

/** The published notice, once its English version is live (the website needs it to have a page). */
async function loadNotice(strapi: Core.Strapi, documentId: string): Promise<{ notice: Notice; category: Category } | null> {
  const rows = (await strapi.db.query(POST).findMany({
    where: { documentId, publishedAt: { $notNull: true } },
    select: ['locale', 'slug', 'title', 'excerpt', 'alertCategory'],
    populate: { department: { select: ['documentId', 'name'] } },
  })) as PostRow[];
  const en = rows.find((r) => r.locale === 'en');
  const category = findCategory(en?.alertCategory);
  if (!en || !category) return null;
  const ur = rows.find((r) => r.locale === 'ur');
  const text = (r: PostRow): NoticeText => ({ title: r.title, excerpt: r.excerpt });
  return { category, notice: { slug: en.slug, department: en.department, text: { en: text(en), ...(ur ? { ur: text(ur) } : {}) } } };
}

/** Confirmed subscribers of a category; department news only goes to that department's subscribers. */
async function audience(strapi: Core.Strapi, notice: Notice, category: Category): Promise<Subscriber[]> {
  const where: Record<string, unknown> = { subscription: 'confirmed', [category.field]: true };
  if (category.key === 'department') {
    if (!notice.department) return [];
    where.departmentId = notice.department.documentId;
  }
  return (await strapi.db.query(SUBSCRIBER).findMany({ where, orderBy: { id: 'asc' } })) as Subscriber[];
}

/**
 * Sends a published notice to its subscribers, once. The log row is written first and its notice id is
 * unique in the database, so a second publish (or the Urdu publish, or a second server) stops there.
 */
export async function sendNoticeAlert(strapi: Core.Strapi, documentId: string): Promise<void> {
  const loaded = await loadNotice(strapi, documentId);
  if (!loaded) return;
  const { notice, category } = loaded;
  const logs = strapi.db.query(ALERT_LOG);
  if (await logs.count({ where: { noticeId: documentId } })) return;

  let logId: number;
  try {
    const row = (await logs.create({
      data: {
        noticeId: documentId,
        notice: notice.text.en.title,
        kind: 'alert',
        category: category.key,
        department: notice.department?.name ?? null,
        departmentId: notice.department?.documentId ?? null,
        recipients: 0,
        deliveryStatus: STATUS.sending,
        sentAt: new Date(),
      },
    })) as { id: number };
    logId = row.id;
  } catch (error) {
    if (await logs.count({ where: { noticeId: documentId } })) return; // another publish got there first
    throw error;
  }
  const finish = (data: { recipients: number; deliveryStatus: string; messages?: PreviewMessage[] }) =>
    logs.update({ where: { id: logId }, data });

  let sent = 0;
  try {
    const people = await audience(strapi, notice, category);
    const compose = (s: Subscriber) => alertMessage(s, notice, category);
    if (!people.length) {
      await finish({ recipients: 0, deliveryStatus: STATUS.nobody });
      return;
    }
    if (!emailIsOn()) {
      await finish({ recipients: people.length, deliveryStatus: STATUS.preview, messages: people.map((s) => preview(compose(s))) });
    } else {
      for (const person of people) {
        try {
          await sendEmail(compose(person));
          sent += 1;
        } catch (error) {
          // The subscriber's number, not the address: personal data stays out of the server log.
          strapi.log.error(`[alerts] email to subscriber ${person.id} failed: ${errorText(error)}`);
        }
      }
      const failed = people.length - sent;
      await finish({ recipients: sent, deliveryStatus: !failed ? STATUS.sent : sent ? `sent, ${failed} failed` : STATUS.failed });
    }
    await sendSms(strapi, people, notice);
    strapi.log.info(`[alerts] "${category.key}" alert done for notice ${documentId} (${people.length} subscribers)`);
  } catch (error) {
    await finish({ recipients: sent, deliveryStatus: STATUS.failed });
    throw error;
  }
}

/** Off unless an SMS provider is configured (sms.ts). */
async function sendSms(strapi: Core.Strapi, people: Subscriber[], notice: Notice): Promise<void> {
  const provider = smsProvider();
  if (!provider) return;
  for (const person of people) {
    if (!person.phone) continue;
    try {
      await provider.send(person.phone, alertSms(person, notice));
    } catch (error) {
      strapi.log.error(`[alerts] SMS to subscriber ${person.id} failed: ${errorText(error)}`);
    }
  }
}

/** A send cut off by a restart is marked, not repeated: some people already got that email. */
export async function markInterruptedSends(strapi: Core.Strapi): Promise<void> {
  await strapi.db.query(ALERT_LOG).updateMany({ where: { deliveryStatus: STATUS.sending }, data: { deliveryStatus: STATUS.interrupted } });
}

/** When someone's record is deleted, the preview copies of their emails go too. */
export async function forgetPreviews(strapi: Core.Strapi, email: string): Promise<void> {
  const logs = strapi.db.query(ALERT_LOG);
  const rows = (await logs.findMany({ where: { messages: { $notNull: true } }, select: ['id', 'kind', 'messages'] })) as Array<{
    id: number;
    kind: string;
    messages: PreviewMessage[] | null;
  }>;
  for (const row of rows) {
    if (!row.messages?.some((m) => m.to === email)) continue;
    const rest = row.messages.filter((m) => m.to !== email);
    if (row.kind === 'subscription' && !rest.length) await logs.delete({ where: { id: row.id } });
    else await logs.update({ where: { id: row.id }, data: { messages: rest } });
  }
}
