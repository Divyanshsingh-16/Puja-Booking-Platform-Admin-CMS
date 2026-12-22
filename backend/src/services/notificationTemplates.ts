import type { Locale } from '@pandit/shared';

export type NotificationEvent =
  | 'booking_received'
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'reschedule_approved'
  | 'booking_reminder';

export interface TemplateContext {
  name: string;
  bookingId: string;
  pujaName: string;
  date: string;
  time: string;
  locale: Locale;
}

export interface RenderedTemplate {
  emailSubject: string;
  emailText: string;
  emailHtml: string;
  whatsappBody: string;
  whatsappTemplate?: { name: string; language: string; parameters: string[] };
}

const COPY: Record<
  NotificationEvent,
  { en: { subject: string; heading: string; intro: string }; hi: { subject: string; heading: string; intro: string } }
> = {
  booking_received: {
    en: {
      subject: 'Booking received - {bookingId}',
      heading: 'We received your booking',
      intro: 'Your booking request has been received. It will be reviewed and is not confirmed yet.',
    },
    hi: {
      subject: 'बुकिंग प्राप्त हुई - {bookingId}',
      heading: 'आपकी बुकिंग प्राप्त हुई',
      intro: 'आपका बुकिंग अनुरोध प्राप्त हुआ है। इसकी समीक्षा की जाएगी; यह अभी पुष्ट नहीं है।',
    },
  },
  booking_confirmed: {
    en: {
      subject: 'Booking confirmed - {bookingId}',
      heading: 'Your booking is confirmed',
      intro: 'Pandit Ji has confirmed your puja booking. We look forward to welcoming you.',
    },
    hi: {
      subject: 'बुकिंग पुष्ट - {bookingId}',
      heading: 'आपकी बुकिंग पुष्ट हो गई',
      intro: 'पंडित जी ने आपकी पूजा बुकिंग की पुष्टि कर दी है। हम आपका स्वागत करने के लिए प्रतीक्षारत हैं।',
    },
  },
  booking_cancelled: {
    en: {
      subject: 'Booking cancelled - {bookingId}',
      heading: 'Your booking was cancelled',
      intro: 'Your booking has been cancelled. Please contact us on WhatsApp or by phone for any further assistance.',
    },
    hi: {
      subject: 'बुकिंग रद्द - {bookingId}',
      heading: 'आपकी बुकिंग रद्द हुई',
      intro: 'आपकी बुकिंग रद्द कर दी गई है। किसी भी सहायता हेतु कृपया व्हाट्सऐप या फोन पर संपर्क करें।',
    },
  },
  reschedule_approved: {
    en: {
      subject: 'Reschedule approved - {bookingId}',
      heading: 'Your booking was rescheduled',
      intro: 'Your new puja date and time are shown below.',
    },
    hi: {
      subject: 'पुनर्निर्धारण स्वीकृत - {bookingId}',
      heading: 'आपकी बुकिंग पुनर्निर्धारित की गई',
      intro: 'आपकी नई पूजा तिथि और समय नीचे दिया गया है।',
    },
  },
  booking_reminder: {
    en: {
      subject: 'Reminder: puja tomorrow - {bookingId}',
      heading: 'Your puja is coming up',
      intro: 'This is a reminder about your scheduled puja. Please arrive a little early.',
    },
    hi: {
      subject: 'स्मरण: पूजा कल - {bookingId}',
      heading: 'आपकी पूजा निकट है',
      intro: 'आपकी निर्धारित पूजा का स्मरण। कृपया थोड़ा पहले पहुँचें।',
    },
  },
};

function fill(text: string, ctx: TemplateContext): string {
  return text.replace(/\{bookingId\}/g, ctx.bookingId);
}

/** Bilingual email/WhatsApp templates. Never machine-translates at send time. */
export function renderNotificationTemplate(event: NotificationEvent, ctx: TemplateContext): RenderedTemplate {
  const locale = ctx.locale === 'hi' ? 'hi' : 'en';
  const copy = COPY[event][locale];
  const subject = fill(copy.subject, ctx);
  const heading = copy.heading;
  const intro = copy.intro;

  const rows = [
    [locale === 'hi' ? 'बुकिंग आईडी' : 'Booking ID', ctx.bookingId],
    [locale === 'hi' ? 'पूजा' : 'Puja', ctx.pujaName],
    [locale === 'hi' ? 'तिथि' : 'Date', ctx.date],
    [locale === 'hi' ? 'समय' : 'Time', ctx.time],
  ];

  const emailText = [heading, '', intro, '', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n');
  const emailHtml = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#FAF6EF;font-family:Georgia,serif;color:#2B1D12">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#FFFDF9;border:1px solid #E8DCC8;border-radius:8px;overflow:hidden">
    <tr><td style="background:#E66A12;padding:20px 24px;color:#FFFFFF">
      <div style="font-size:20px;letter-spacing:0.5px">Pandit Ji Puja Services</div>
      <div style="font-size:12px;color:#FFFFFF;opacity:0.85">Trimbakeshwar</div>
    </td></tr>
    <tr><td style="padding:24px">
      <h1 style="font-size:22px;margin:0 0 12px;color:#2B1D12">${heading}</h1>
      <p style="font-size:15px;line-height:1.6;margin:0 0 16px">${intro}</p>
      <table role="presentation" style="width:100%;font-size:14px;border-collapse:collapse">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:8px 0;color:#6E5A49;border-bottom:1px solid #F3ECE0">${label}</td><td style="padding:8px 0;text-align:right;border-bottom:1px solid #F3ECE0">${value}</td></tr>`,
          )
          .join('')}
      </table>
      <p style="font-size:12px;color:#6E5A49;margin-top:24px">${locale === 'hi' ? 'यह एक स्वचालित सूचना है। कृपया इस ईमेल का उत्तर न दें।' : 'This is an automated notification. Please do not reply to this email.'}</p>
    </td></tr>
  </table>
</body></html>`;

  const whatsappBody = `${heading}\n${ctx.bookingId} · ${ctx.pujaName}\n${ctx.date} ${ctx.time}`;
  const templatedEvents: Partial<Record<NotificationEvent, string>> = {
    booking_received: 'booking_received',
    booking_confirmed: 'booking_confirmed',
    booking_cancelled: 'booking_cancelled',
    reschedule_approved: 'reschedule_approved',
    booking_reminder: 'booking_reminder',
  };
  const templateName = templatedEvents[event];

  return {
    emailSubject: subject,
    emailText,
    emailHtml,
    whatsappBody,
    ...(templateName
      ? {
          whatsappTemplate: {
            name: templateName,
            language: locale === 'hi' ? 'hi' : 'en',
            parameters: [ctx.name, ctx.bookingId, ctx.pujaName, `${ctx.date} ${ctx.time}`],
          },
        }
      : {}),
  };
}
