/*
 * SMS adapter. OFF unless SMS_PROVIDER, SMS_API_URL, SMS_API_KEY and SMS_FROM are all set; nothing is sent or
 * logged as sent while it is off, and the website says "SMS alerts: coming soon".
 *
 * "http" fits gateways that take a JSON POST { from, to, text } with a bearer key. For a gateway with
 * another format, add an entry to PROVIDERS. Before switching SMS on, add a one-time code to the sign-up
 * form: phone numbers are not verified yet, so a number could belong to someone else.
 */

export interface SmsProvider {
  send(to: string, text: string): Promise<void>;
}

interface SmsSettings {
  url: string;
  key: string;
  from: string;
}

const PROVIDERS: Record<string, (s: SmsSettings) => SmsProvider> = {
  http: ({ url, key, from }) => ({
    async send(to, text) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ from, to, text }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`SMS gateway answered ${response.status}`);
    },
  }),
};

/** The configured provider, or null (the default): SMS is off. */
export function smsProvider(): SmsProvider | null {
  const { SMS_PROVIDER, SMS_API_URL, SMS_API_KEY, SMS_FROM } = process.env;
  if (!SMS_PROVIDER || !SMS_API_URL || !SMS_API_KEY || !SMS_FROM) return null;
  return PROVIDERS[SMS_PROVIDER]?.({ url: SMS_API_URL, key: SMS_API_KEY, from: SMS_FROM }) ?? null;
}
