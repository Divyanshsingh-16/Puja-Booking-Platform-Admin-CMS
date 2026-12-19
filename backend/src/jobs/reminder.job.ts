import { Booking } from '../models/Booking';
import { BookingHistory } from '../models/BookingHistory';
import { Puja } from '../models/Puja';
import { logger } from '../config/logger';
import { notifyBookingEvent } from '../services/notification.service';

/**
 * Sends reminders for tomorrow's confirmed bookings exactly once (tracked in
 * BookingHistory). Notification providers must be configured for delivery;
 * otherwise records are marked as skipped by the notification service.
 */
export async function sendUpcomingReminders(now = new Date()): Promise<number> {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const bookings = await Booking.find({
    pujaDate: { $gte: start, $lt: end },
    status: 'confirmed',
    isDeleted: false,
  }).limit(200);

  let sent = 0;
  for (const booking of bookings) {
    const alreadySent = await BookingHistory.exists({ booking: booking._id, action: 'reminder_sent' });
    if (alreadySent) continue;
    const puja = await Puja.findById(booking.puja).select('name').lean();
    await notifyBookingEvent({
      event: 'booking_reminder',
      locale: booking.devotee.locale as 'en' | 'hi',
      customer: {
        id: String(booking.customer),
        name: booking.devotee.name,
        email: booking.devotee.email,
        phone: booking.devotee.phone,
      },
      booking: { id: String(booking._id), bookingId: booking.bookingId },
      pujaName: puja?.name.en ?? '',
      date: booking.pujaDate.toISOString().slice(0, 10),
      time: `${booking.slotStartTime} - ${booking.slotEndTime}`,
      amount: `₹${booking.amount.totalAmount}`,
    });
    await BookingHistory.create({
      booking: booking._id,
      action: 'reminder_sent',
      actorLabel: 'system',
    });
    sent += 1;
  }
  return sent;
}

/** Starts a lightweight in-process scheduler. Returns a stop function. */
export function startReminderJob(): () => void {
  const run = () => {
    sendUpcomingReminders()
      .then((count) => {
        if (count > 0) logger.info('Puja reminders queued', { count });
      })
      .catch((error) => logger.warn('Reminder job failed', error instanceof Error ? { name: error.name } : undefined));
  };
  run();
  const timer = setInterval(run, 6 * 60 * 60 * 1000);
  timer.unref();
  return () => clearInterval(timer);
}
