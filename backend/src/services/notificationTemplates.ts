import type { Locale } from '@pandit/shared';

export type NotificationEvent =
  | 'booking_received'
  | 'booking_confirmed'
  | 'payment_success'
  | 'payment_failed'
  | 'booking_cancelled'
  | 'reschedule_approved'
  | 'booking_reminder'
  | 'refund_processed';

export interface TemplateContext {
  name: string;
  bookingId: string;
  pujaName: string;
  date: string;
  time: string;
  amount: string;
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
  payment_success: {
    en: {
      subject: 'Payment received - {bookingId}',
      heading: 'Payment received',
      intro: 'We received your payment. A receipt is available in your account.',
    },
    hi: {
      subject: 'भुगतान प्राप्त - {bookingId}',
      heading: 'भुगतान प्राप्त हुआ',
      intro: 'आपका भुगतान प्राप्त हो गया। रसीद आपके खाते में उपलब्ध है।',
    },
  },
  payment_failed: {
    en: {
      subject: 'Payment failed - {bookingId}',
      heading: 'Your payment could not be completed',
      intro: 'Your payment did not go through. Your booking is still pending and no money was captured.',
    },
    hi: {
      subject: 'भुगतान असफल - {bookingId}',
      heading: 'आपका भुगतान पूर्ण नहीं हो सका',
      intro: 'आपका भुगतान नहीं हुआ। आपकी बुकिंग अभी लंबित है और कोई राशि नहीं ली गई।',
    },
  },
  booking_cancelled: {
    en: {
      subject: 'Booking cancelled - {bookingId}',
      heading: 'Your booking was cancelled',
      intro: 'Your booking has been cancelled. If a refund is due it will be processed per our refund policy.',
    },
    hi: {
      subject: 'बुकिंग रद्द - {bookingId}',
      heading: 'आपकी बुकिंग रद्द हुई',
      intro: 'आपकी बुकिंग रद्द कर दी गई है। यदि धनवापसी देय है तो वह हमारी रिफंड नीति के अनुसार होगी।',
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
  refund_processed: {
    en: {
      subject: 'Refund processed - {bookingId}',
      heading: 'Your refund was processed',
      intro: 'Your refund has been processed with the payment provider. Bank timelines may apply.',
    },
    hi: {
      subject: 'धनवापसी पूर्ण - {bookingId}',
      heading: 'आपकी धनवापसी प्रक्रिया पूर्ण हुई',
      intro: 'आपकी धनवापसी भुगतान प्रदाता के माध्यम से संसाधित की गई है। बैंक समय ले सकता है।',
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
    [locale === 'hi' ? 'राशि' : 'Amount', ctx.amount],
  ];

  const emailText = [heading, '', intro, '', ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n');
  const emailHtml = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#FFF9F0;font-family:Georgia,serif;color:#30251F">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E8D8BF;border-radius:8px;overflow:hidden">
    <tr><td style="background:#8F3028;padding:20px 24px;color:#FFF9F0">
      <div style="font-size:20px;letter-spacing:0.5px">Pandit Ji Puja Services</div>
      <div style="font-size:12px;color:#F3E7D2">Trimbakeshwar</div>
    </td></tr>
    <tr><td style="padding:24px">
      <h1 style="font-size:22px;margin:0 0 12px;color:#8F3028">${heading}</h1>
      <p style="font-size:15px;line-height:1.6;margin:0 0 16px">${intro}</p>
      <table role="presentation" style="width:100%;font-size:14px;border-collapse:collapse">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:8px 0;color:#7a6a5c;border-bottom:1px solid #F3E7D2">${label}</td><td style="padding:8px 0;text-align:right;border-bottom:1px solid #F3E7D2">${value}</td></tr>`,
          )
          .join('')}
      </table>
      <p style="font-size:12px;color:#7a6a5c;margin-top:24px">${locale === 'hi' ? 'यह एक स्वचालित सूचना है। कृपया इस ईमेल का उत्तर न दें।' : 'This is an automated notification. Please do not reply to this email.'}</p>
    </td></tr>
  </table>
</body></html>`;

  const whatsappBody = `${heading}\n${ctx.bookingId} · ${ctx.pujaName}\n${ctx.date} ${ctx.time}\n${ctx.amount}`;
  const templatedEvents: Partial<Record<NotificationEvent, string>> = {
    booking_received: 'booking_received',
    booking_confirmed: 'booking_confirmed',
    payment_success: 'payment_success',
    payment_failed: 'payment_failed',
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
            parameters: [ctx.name, ctx.bookingId, ctx.pujaName, `${ctx.date} ${ctx.time}`, ctx.amount],
          },
        }
      : {}),
  };
}
