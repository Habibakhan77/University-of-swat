/** The small part of nodemailer we use (the package ships no types). */
declare module 'nodemailer' {
  interface Mail {
    from: string;
    to: { name: string; address: string };
    subject: string;
    text: string;
    html: string;
    headers?: Record<string, string>;
  }
  export interface Transporter {
    sendMail(mail: Mail): Promise<unknown>;
  }
  interface Options {
    host: string;
    port: number;
    secure: boolean;
    auth?: { user: string; pass: string };
    pool: true;
    maxConnections: number;
    connectionTimeout: number;
    greetingTimeout: number;
    socketTimeout: number;
  }
  const nodemailer: { createTransport(options: Options): Transporter };
  export default nodemailer;
}
