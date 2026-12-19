import type { Locale } from '@pandit/shared';
import { Notification } from '../models/Notification';
import { logger } from '../config/logger';
import { sendEmail } from '../integrations/email';
import { sendWhatsApp } from '../integrations/whatsapp';
import {
  renderNotificationTemplate,
  type NotificationEvent,
  type TemplateContext,
} from './notificationTemplates';

export interface NotifyInput {
  event: NotificationEvent;
  locale: Locale;
  customer: { id?: string | null; name: string; email: string; phone: string };
  booking?: { id?: string | null; bookingId: string };
  pujaName: string;
  date: string;
  time: string;
  amount: string;
}

export interface NotifyResult {
  email: 'sent' | 'skipped' | 'failed';
  whatsapp: 'sent' | 'skipped' | 'failed';
}

async function deliver(params: {
  channel: 'email' | 'whatsapp';
  event: NotificationEvent;
  recipient: string;
  locale: Locale;
  input: NotifyInput;
  subject: { en: string; hi: string };
  body: { en: string; hi: string };
  send: () => Promise<{ sent: boolean; reason?: string; providerMessageId?: string }>;
}): Promise<'sent' | 'skipped' | 'failed'> {
  const doc = await Notification.create({
    channel: params.channel,
    event: params.event,
    recipient: params.recipient,
    customer: params.input.customer.id ?? null,
    booking: params.input.booking?.id ?? null,
    locale: params.locale,
    subject: params.subject,
    body: params.body,
    status: 'queued',
  });

  try {
    const result = await params.send();
    if (result.sent) {
      doc.status = 'sent';
      doc.providerMessageId = result.providerMessageId ?? '';
      doc.sentAt = new Date();
    } else {
      const notConfigured = result.reason?.includes('not_configured');
      doc.status = notConfigured ? 'skipped' : 'failed';
      doc.error = result.reason ?? 'unknown_error';
    }
    await doc.save();
    return doc.status === 'sent' ? 'sent' : doc.status === 'skipped' ? 'skipped' : 'failed';
  } catch (error) {
    doc.status = 'failed';
    doc.error = error instanceof Error ? error.name : 'unknown_error';
    await doc.save();
    logger.warn('Notification delivery error', { channel: params.channel, event: params.event });
    return 'failed';
  }
}

/**
 * Sends bilingual booking notifications without ever blocking the booking
 * workflow. Missing provider credentials result in `skipped`, not fake success.
 */
export async function notifyBookingEvent(input: NotifyInput): Promise<NotifyResult> {
  const ctx: TemplateContext = {
    name: input.customer.name,
    bookingId: input.booking?.bookingId ?? '',
    pujaName: input.pujaName,
    date: input.date,
    time: input.time,
    amount: input.amount,
    locale: input.locale,
  };
  const rendered = renderNotificationTemplate(input.event, ctx);

  const email = await deliver({
    channel: 'email',
    event: input.event,
    recipient: input.customer.email,
    locale: input.locale,
    input,
    subject: { en: rendered.emailSubject, hi: rendered.emailSubject },
    body: { en: rendered.emailText, hi: rendered.emailText },
    send: () =>
      sendEmail({
        to: input.customer.email,
        subject: rendered.emailSubject,
        html: rendered.emailHtml,
        text: rendered.emailText,
      }),
  });

  const whatsapp = input.customer.phone
    ? await deliver({
        channel: 'whatsapp',
        event: input.event,
        recipient: input.customer.phone,
        locale: input.locale,
        input,
        subject: { en: rendered.emailSubject, hi: rendered.emailSubject },
        body: { en: rendered.whatsappBody, hi: rendered.whatsappBody },
        send: () =>
          sendWhatsApp({
            to: input.customer.phone,
            body: rendered.whatsappBody,
            ...(rendered.whatsappTemplate ? { template: rendered.whatsappTemplate } : {}),
          }),
      })
    : 'skipped';

  return { email, whatsapp };
}
