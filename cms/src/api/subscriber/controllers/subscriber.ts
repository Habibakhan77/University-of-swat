import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Core } from '@strapi/strapi';
import { alreadySubscribedMessage, confirmMessage } from '../../../alerts/messages';
import { CATEGORIES, DEPARTMENT, SUBSCRIBER, type PreferenceField, type Subscriber } from '../../../alerts/model';
import { deliverSubscriptionEmail, forgetPreviews } from '../../../alerts/send';

/** Same limits as the website form (frontend/src/lib/alerts-model.ts). */
const EMAIL = /^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;]{2,}$/;
const PHONE = /^[+\d][\d\s()-]{5,29}$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
/** The confirmation email greets the name, so it must not carry a link someone else chose. */
const LINK = /:\/\/|www\.|[<>\r\n]/i;

/*
 * Field notes: "subscription" and "deliveryStatus" (Alert log) are not called "status", because Strapi's admin
 * overwrites a field of that name. "token" has type password so the admin API never returns it; it is written
 * with strapi.db.query, which stores it as is (it must go into every email).
 */

/** Sign-ups that are not confirmed are deleted after this long. */
const PENDING_MS = 7 * 24 * 60 * 60 * 1000;
/** One address gets at most one subscription email in this time, however often it is entered. */
const COOLDOWN_MS = 10 * 60 * 1000;

interface Ctx {
  request: { headers: Record<string, unknown>; body?: unknown };
  status: number;
  body: unknown;
}

const reply = (ctx: Ctx, status: number, body: unknown) => {
  ctx.status = status;
  ctx.body = body;
};

/** The website shares CONTACT_FORM_SECRET (or REVALIDATE_SECRET) with Strapi, as for the contact form. */
function authorised(ctx: Ctx): boolean {
  const secret = process.env.CONTACT_FORM_SECRET || process.env.REVALIDATE_SECRET;
  if (!secret) {
    reply(ctx, 503, { error: { status: 503, message: 'Alerts are not configured (CONTACT_FORM_SECRET).' } });
    return false;
  }
  const given = ctx.request.headers['x-contact-secret'];
  const a = Buffer.from(typeof given === 'string' ? given : '');
  const b = Buffer.from(secret);
  if (a.length === b.length && timingSafeEqual(a, b)) return true;
  reply(ctx, 403, { error: { status: 403, message: 'Requests are accepted from the website only.' } });
  return false;
}

type Input = Record<string, unknown>;

const readInput = (ctx: Ctx): Input => {
  const body = ctx.request.body;
  return body && typeof body === 'object' ? (body as Input) : {};
};

const text = (input: Input, key: string) => {
  const value = input[key];
  return typeof value === 'string' ? value.trim() : '';
};

type Preferences = Pick<Subscriber, 'name' | 'phone' | 'department' | 'departmentId' | PreferenceField>;

/** The fields a person can choose, checked; null when something is wrong. */
async function readPreferences(strapi: Core.Strapi, input: Input): Promise<Preferences | null> {
  const name = text(input, 'name');
  const phone = text(input, 'phone');
  const slug = text(input, 'department');
  if (!name || name.length > 120 || LINK.test(name)) return null;
  if (phone && !PHONE.test(phone)) return null;

  let department: { documentId: string; name: string } | null = null;
  if (slug) {
    department = (await strapi.db.query(DEPARTMENT).findOne({
      where: { slug, locale: 'en', publishedAt: { $notNull: true }, $or: [{ isActive: true }, { isActive: { $null: true } }] },
      select: ['documentId', 'name'],
    })) as { documentId: string; name: string } | null;
    if (!department) return null;
  }
  const chosen = new Set<unknown>(Array.isArray(input.categories) ? input.categories : []);
  const wants = Object.fromEntries(CATEGORIES.map((c) => [c.field, chosen.has(c.key)])) as Record<PreferenceField, boolean>;
  if (!CATEGORIES.some((c) => wants[c.field])) return null;
  if (wants.departmentNews && !department) return null;
  return { name, phone: phone || null, department: department?.name ?? null, departmentId: department?.documentId ?? null, ...wants };
}

async function deleteExpired(strapi: Core.Strapi): Promise<void> {
  const query = strapi.db.query(SUBSCRIBER);
  const expired = (await query.findMany({
    where: { subscription: 'pending', consentAt: { $lt: new Date(Date.now() - PENDING_MS) } },
    select: ['id', 'email'],
    limit: 50,
  })) as Array<{ id: number; email: string }>;
  for (const row of expired) {
    await query.delete({ where: { id: row.id } });
    await forgetPreviews(strapi, row.email);
  }
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const subscribers = () => strapi.db.query(SUBSCRIBER);

  /** The subscriber a secret link belongs to. */
  const byToken = async (input: Input): Promise<Subscriber | null> => {
    const token = text(input, 'token');
    if (!TOKEN.test(token)) return null;
    const row = (await subscribers().findOne({ where: { token } })) as Subscriber | null;
    if (row?.subscription === 'pending' && Date.now() - new Date(row.consentAt).getTime() > PENDING_MS) return null;
    return row;
  };
  const unknownLink = (ctx: Ctx) => reply(ctx, 404, { error: { status: 404, message: 'This link is not valid.' } });
  const invalid = (ctx: Ctx) => reply(ctx, 400, { error: { status: 400, message: 'Invalid fields.' } });

  return {
    /** Answers the same for new, waiting and confirmed addresses, so nobody can test who is subscribed. */
    async subscribe(ctx: Ctx) {
      if (!authorised(ctx)) return;
      const input = readInput(ctx);
      const email = text(input, 'email').toLowerCase();
      const language = input.language === 'ur' ? 'ur' : 'en';
      const preferences = await readPreferences(strapi, input);
      if (!preferences || !EMAIL.test(email) || email.length > 254 || input.consent !== true) return invalid(ctx);

      await deleteExpired(strapi);
      const now = new Date();
      const existing = (await subscribers().findOne({ where: { email } })) as Subscriber | null;
      const recent = Boolean(existing?.lastEmailAt && now.getTime() - new Date(existing.lastEmailAt).getTime() < COOLDOWN_MS);

      if (!existing) {
        let created: Subscriber | null = null;
        try {
          created = (await subscribers().create({
            data: {
              ...preferences,
              email,
              language,
              subscription: 'pending',
              consentAt: now,
              lastEmailAt: now,
              token: randomBytes(32).toString('base64url'),
            },
          })) as Subscriber;
        } catch (error) {
          // Sent twice at the same moment: the first request already handles it.
          if (!(await subscribers().count({ where: { email } }))) throw error;
        }
        if (created) await deliverSubscriptionEmail(strapi, confirmMessage(created));
      } else if (existing.subscription === 'pending') {
        const updated = (await subscribers().update({
          where: { id: existing.id },
          data: { ...preferences, language, consentAt: now, ...(recent ? {} : { lastEmailAt: now }) },
        })) as Subscriber;
        if (!recent) await deliverSubscriptionEmail(strapi, confirmMessage(updated));
      } else if (!recent) {
        // A confirmed person's choices change only through their private link.
        await subscribers().update({ where: { id: existing.id }, data: { lastEmailAt: now } });
        await deliverSubscriptionEmail(strapi, alreadySubscribedMessage(existing));
      }
      reply(ctx, 201, { data: { ok: true } });
    },

    async confirm(ctx: Ctx) {
      if (!authorised(ctx)) return;
      const person = await byToken(readInput(ctx));
      if (!person) return unknownLink(ctx);
      if (person.subscription !== 'confirmed') {
        await subscribers().update({ where: { id: person.id }, data: { subscription: 'confirmed', confirmedAt: new Date() } });
      }
      reply(ctx, 200, { data: { ok: true } });
    },

    /** The person's own choices, for the "manage my alerts" page. */
    async view(ctx: Ctx) {
      if (!authorised(ctx)) return;
      const person = await byToken(readInput(ctx));
      if (!person) return unknownLink(ctx);
      const department = person.departmentId
        ? ((await strapi.db.query(DEPARTMENT).findOne({ where: { documentId: person.departmentId }, select: ['slug'] })) as { slug: string } | null)
        : null;
      reply(ctx, 200, {
        data: {
          name: person.name,
          email: person.email,
          phone: person.phone ?? '',
          department: department?.slug ?? '',
          categories: CATEGORIES.filter((c) => person[c.field]).map((c) => c.key),
        },
      });
    },

    async updatePreferences(ctx: Ctx) {
      if (!authorised(ctx)) return;
      const input = readInput(ctx);
      const person = await byToken(input);
      if (!person) return unknownLink(ctx);
      const preferences = await readPreferences(strapi, input);
      if (!preferences) return invalid(ctx);
      await subscribers().update({ where: { id: person.id }, data: { ...preferences, language: input.language === 'ur' ? 'ur' : 'en' } });
      reply(ctx, 200, { data: { ok: true } });
    },

    /** Deletes the person's record. */
    async unsubscribe(ctx: Ctx) {
      if (!authorised(ctx)) return;
      const person = await byToken(readInput(ctx));
      if (!person) return unknownLink(ctx);
      await subscribers().delete({ where: { id: person.id } });
      await forgetPreviews(strapi, person.email);
      reply(ctx, 200, { data: { ok: true } });
    },
  };
};
