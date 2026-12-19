import { Resend } from 'resend';
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

export type IntegrationResult = { sent: true; providerMessageId: string } | { sent: false; reason: string };

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY || env.SMTP_HOST);
}

let resend: Resend | null = null;
let smtp: Transporter | null = null;

/**
 * Sends an email via Resend or SMTP. Returns `sent: false` with a reason when
 * the provider is not configured - delivery is never simulated.
 */
export async function sendEmail(message: EmailMessage): Promise<IntegrationResult> {
  if (!isEmailConfigured()) return { sent: false, reason: 'email_provider_not_configured' };

  try {
    if (env.RESEND_API_KEY) {
      resend ??= new Resend(env.RESEND_API_KEY);
      const { data, error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
      if (error || !data) return { sent: false, reason: error?.message ?? 'resend_unknown_error' };
      return { sent: true, providerMessageId: data.id };
    }

    smtp ??= nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
    const info = await smtp.sendMail({
      from: env.EMAIL_FROM,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
    return { sent: true, providerMessageId: info.messageId };
  } catch (error) {
    logger.warn('Email delivery failed', error instanceof Error ? { name: error.name } : undefined);
    return { sent: false, reason: 'email_delivery_failed' };
  }
}
