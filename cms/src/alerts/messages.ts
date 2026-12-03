import type { Category, Language, Message, Subscriber } from './model';

/* The emails, in English and Urdu: plain text plus a simple HTML version. */

const siteUrl = () => (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const pageUrl = (path: string, language: Language) => `${siteUrl()}${language === 'ur' ? '/ur' : ''}${path}`;
const tokenUrl = (page: 'confirm' | 'manage' | 'unsubscribe', s: Subscriber) =>
  pageUrl(`/alerts/${page}?token=${s.token}`, s.language);

const T = {
  en: {
    university: 'University of Swat',
    hello: (name: string) => `Dear ${name},`,
    manage: 'Manage my alerts',
    unsubscribe: 'Unsubscribe',
    why: 'You get this email because you signed up for University of Swat alerts.',
    confirmSubject: 'Confirm your subscription to University of Swat alerts',
    confirmText:
      'Please confirm that you want alerts from the University of Swat. You will get no alerts until you confirm. The link works for 7 days.',
    confirmButton: 'Confirm my subscription',
    confirmIgnore: 'If you did not ask for this, ignore this email. You will not get any alerts.',
    againSubject: 'You already get University of Swat alerts',
    againText:
      'Someone entered this email address in our alerts form, and it is already subscribed. Nothing has changed. Use the link below if you want to change what you get.',
    read: 'Read the notice',
  },
  ur: {
    university: 'جامعہ سوات',
    hello: (name: string) => `${name}، السلام علیکم!`,
    manage: 'میرے الرٹس کا انتظام',
    unsubscribe: 'الرٹس بند کریں',
    why: 'آپ کو یہ ای میل اس لیے ملی ہے کہ آپ نے جامعہ سوات کے الرٹس کے لیے اندراج کیا تھا۔',
    confirmSubject: 'جامعہ سوات کے الرٹس کے لیے اپنے اندراج کی تصدیق کریں',
    confirmText:
      'براہ کرم تصدیق کریں کہ آپ جامعہ سوات سے الرٹس چاہتے ہیں۔ تصدیق سے پہلے کوئی الرٹ نہیں بھیجا جائے گا۔ یہ لنک 7 دن تک کارآمد ہے۔',
    confirmButton: 'میرے اندراج کی تصدیق کریں',
    confirmIgnore: 'اگر آپ نے یہ درخواست نہیں کی تو اس ای میل کو نظر انداز کر دیں۔ آپ کو کوئی الرٹ نہیں ملے گا۔',
    againSubject: 'آپ پہلے سے جامعہ سوات کے الرٹس حاصل کر رہے ہیں',
    againText:
      'کسی نے یہ ای میل پتہ ہمارے الرٹس فارم میں درج کیا، اور یہ پہلے سے شامل ہے۔ کچھ تبدیل نہیں ہوا۔ اپنی پسند بدلنے کے لیے نیچے دیا گیا لنک استعمال کریں۔',
    read: 'نوٹس پڑھیں',
  },
} as const;

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Mail headers are one line: a title or name must never add another. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

interface Link {
  label: string;
  url: string;
}

interface Parts {
  subject: string;
  heading?: string;
  paragraphs: string[];
  button: Link;
  footer: string[];
  links?: Link[];
}

function build(s: Subscriber, { subject, heading, paragraphs, button, footer, links = [] }: Parts): Message {
  const t = T[s.language];
  const hello = t.hello(oneLine(s.name));
  const text = [
    hello,
    ...(heading ? [heading] : []),
    ...paragraphs,
    `${button.label}:\n${button.url}`,
    '---',
    ...footer,
    ...links.map((l) => `${l.label}:\n${l.url}`),
    t.university,
  ].join('\n\n');

  const p = (content: string, style = '') => `<p style="margin:0 0 16px;${style}">${content}</p>`;
  const html = [
    `<!doctype html><html lang="${s.language}" dir="${s.language === 'ur' ? 'rtl' : 'ltr'}">`,
    '<body style="margin:0;background:#f4f5f4;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2a20">',
    '<div style="max-width:560px;margin:0 auto;padding:24px">',
    `<div style="background:#182d1a;color:#fff;padding:16px 24px;border-radius:12px 12px 0 0;font-weight:bold">${t.university}</div>`,
    '<div style="background:#fff;padding:24px;border-radius:0 0 12px 12px">',
    p(escape(hello)),
    heading ? p(escape(heading), 'font-size:20px;font-weight:bold') : '',
    ...paragraphs.map((x) => p(escape(x))),
    p(
      `<a href="${escape(button.url)}" style="display:inline-block;background:#28492c;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${escape(button.label)}</a>`,
    ),
    '</div><div style="padding:16px 24px;font-size:13px;color:#525958">',
    ...footer.map((x) => p(escape(x))),
    links.map((l) => `<a href="${escape(l.url)}" style="color:#28492c">${escape(l.label)}</a>`).join(' &nbsp;·&nbsp; '),
    '</div></div></body></html>',
  ].join('');
  return { to: s.email, subject: oneLine(subject), text, html };
}

/** Double opt-in: asks the person to confirm. */
export function confirmMessage(s: Subscriber): Message {
  const t = T[s.language];
  return build(s, {
    subject: t.confirmSubject,
    paragraphs: [t.confirmText],
    button: { label: t.confirmButton, url: tokenUrl('confirm', s) },
    footer: [t.confirmIgnore],
  });
}

/** Someone signed up again with a confirmed address: only its owner is told, the website shows no difference. */
export function alreadySubscribedMessage(s: Subscriber): Message {
  const t = T[s.language];
  return build(s, {
    subject: t.againSubject,
    paragraphs: [t.againText],
    button: { label: t.manage, url: tokenUrl('manage', s) },
    footer: [t.why],
    links: [{ label: t.unsubscribe, url: tokenUrl('unsubscribe', s) }],
  });
}

export interface NoticeText {
  title: string;
  excerpt: string | null;
}

export interface Notice {
  slug: string;
  department: { documentId: string; name: string } | null;
  text: { en: NoticeText; ur?: NoticeText };
}

export function alertMessage(s: Subscriber, notice: Notice, category: Category): Message {
  const t = T[s.language];
  const { title, excerpt } = notice.text[s.language] ?? notice.text.en;
  const unsubscribeUrl = tokenUrl('unsubscribe', s);
  const message = build(s, {
    subject: `${title} (${t.university})`,
    heading: title,
    paragraphs: excerpt ? [excerpt] : [],
    button: { label: t.read, url: pageUrl(`/news/${notice.slug}`, s.language) },
    footer: [category[s.language], t.why],
    links: [
      { label: t.manage, url: tokenUrl('manage', s) },
      { label: t.unsubscribe, url: unsubscribeUrl },
    ],
  });
  return { ...message, unsubscribeUrl };
}

/** One short text for SMS alerts (off by default, see sms.ts). */
export function alertSms(s: Subscriber, notice: Notice): string {
  const { title } = notice.text[s.language] ?? notice.text.en;
  return `${T[s.language].university}: ${oneLine(title)} ${pageUrl(`/news/${notice.slug}`, s.language)}`;
}
