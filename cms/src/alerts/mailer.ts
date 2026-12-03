import nodemailer, { type Transporter } from 'nodemailer';
import type { Message } from './model';

/*
 * Email through SMTP. Without SMTP_HOST and SMTP_FROM nothing is sent: callers then keep the messages
 * in the Alert log as "preview (not sent)".
 */

function settings() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_FROM) return null;
  return {
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: SMTP_SECURE === 'true',
    from: SMTP_FROM,
    auth: SMTP_USERNAME ? { user: SMTP_USERNAME, pass: SMTP_PASSWORD ?? '' } : undefined,
  };
}

export const emailIsOn = (): boolean => settings() !== null;

let transporter: Transporter | undefined;

/** Sends one email. Call only when `emailIsOn()`. */
export async function sendEmail(message: Message): Promise<void> {
  const smtp = settings();
  if (!smtp) throw new Error('SMTP is not set');
  const { from, ...server } = smtp;
  transporter ??= nodemailer.createTransport({
    ...server,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  await transporter.sendMail({
    from,
    // An address object, so nothing in it can be read as a second recipient.
    to: { name: '', address: message.to },
    subject: message.subject,
    text: message.text,
    html: message.html,
    headers: message.unsubscribeUrl ? { 'List-Unsubscribe': `<${message.unsubscribeUrl}>` } : undefined,
  });
}
