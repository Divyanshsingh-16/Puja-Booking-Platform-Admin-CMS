import { env } from '../config/env';
import { logger } from '../config/logger';
import type { IntegrationResult } from './email';

export interface WhatsAppMessage {
  to: string;
  body: string;
  template?: { name: string; language: string; parameters?: string[] };
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);
}

/**
 * Sends via the WhatsApp Business Platform (Meta Cloud API). When templates
 * are required by Meta (outside the 24h window), pass `template`.
 * Returns `sent: false` when not configured - never pretends delivery.
 */
export async function sendWhatsApp(message: WhatsAppMessage): Promise<IntegrationResult> {
  if (!isWhatsAppConfigured()) return { sent: false, reason: 'whatsapp_provider_not_configured' };

  const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const payload = message.template
    ? {
        messaging_product: 'whatsapp',
        to: message.to,
        type: 'template',
        template: {
          name: message.template.name,
          language: { code: message.template.language },
          components: message.template.parameters?.length
            ? [{ type: 'body', parameters: message.template.parameters.map((text) => ({ type: 'text', text })) }]
            : [],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: message.to,
        type: 'text',
        text: { preview_url: false, body: message.body },
      };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = (await response.json()) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    if (!response.ok) {
      logger.warn('WhatsApp delivery failed', { status: response.status });
      return { sent: false, reason: 'whatsapp_delivery_failed' };
    }
    const id = json.messages?.[0]?.id;
    return id ? { sent: true, providerMessageId: id } : { sent: false, reason: 'whatsapp_no_message_id' };
  } catch (error) {
    logger.warn('WhatsApp request error', error instanceof Error ? { name: error.name } : undefined);
    return { sent: false, reason: 'whatsapp_request_failed' };
  }
}
