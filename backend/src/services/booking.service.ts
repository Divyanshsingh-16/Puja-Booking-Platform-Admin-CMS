import crypto from 'node:crypto';
import { Types } from 'mongoose';
import { CAPACITY_HOLDING_STATUSES, type BookingStatus } from '@pandit/shared';
import { logger } from '../config/logger';
import { Booking } from '../models/Booking';
import { BookingHistory } from '../models/BookingHistory';
import { Coupon } from '../models/Coupon';
import { Customer } from '../models/Customer';
import { MuhuratDate } from '../models/MuhuratDate';
import { Puja } from '../models/Puja';
import { TimeSlot } from '../models/TimeSlot';
import { WebsiteSettings } from '../models/WebsiteSettings';
import { ApiError } from '../utils/ApiError';
import { isPaymentsConfigured } from '../integrations/razorpay';
import { moveSlot, releaseSlot, reserveSlot, toDayStart } from './availability.service';
import { notifyBookingEvent } from './notification.service';
import { calculatePricing, checkCoupon, type CouponLike } from './pricing.service';

export interface DevoteeInput {
  name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  gotra: string;
  numberOfDevotees: number;
  requirements: string;
  specialInstructions: string;
  locale: 'en' | 'hi';
}

export interface CreateBookingInput {
  pujaId: string;
  muhuratDateId: string;
  timeSlotId: string;
  devotee: DevoteeInput;
  paymentMode: 'advance' | 'full';
  couponCode?: string;
  termsAccepted: true;
}

const BOOKING_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingId(year = new Date().getUTCFullYear()): string {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += BOOKING_ID_ALPHABET[crypto.randomInt(0, BOOKING_ID_ALPHABET.length)];
  return `PJ-${year}-${suffix}`;
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function canHoldCapacity(status: BookingStatus): boolean {
  return CAPACITY_HOLDING_STATUSES.includes(status);
}

export async function createBooking(input: CreateBookingInput, userId?: string) {
  const puja = await Puja.findOne({ _id: input.pujaId, isPublished: true, isDeleted: false }).lean();
  if (!puja) throw ApiError.notFound('Puja service not found');

  const muhurat = await MuhuratDate.findOne({
    _id: input.muhuratDateId,
    isPublished: true,
    isDeleted: false,
    isBlocked: false,
  }).lean();
  if (!muhurat) throw ApiError.notFound('Selected date is not available');
  if (muhurat.status === 'unavailable') throw ApiError.badRequest('Selected date is not available');
  if (toDayStart(muhurat.date) < toDayStart(new Date())) throw ApiError.badRequest('Selected date has already passed');
  const supported = muhurat.supportedPujas ?? [];
  if (supported.length > 0 && !supported.some((id) => String(id) === input.pujaId)) {
    throw ApiError.badRequest('This puja is not offered on the selected date');
  }

  const slot = await TimeSlot.findOne({
    _id: input.timeSlotId,
    muhuratDate: muhurat._id,
    isActive: true,
  }).lean();
  if (!slot) throw ApiError.notFound('Selected time slot is not available');
  if (slot.bookedCount >= slot.capacity) throw ApiError.conflict('This time slot is fully booked', 'SLOT_FULL');

  const settings = await WebsiteSettings.findOne({ key: 'site' }).lean();
  const advancePercentage = settings?.booking?.advancePercentage ?? 30;

  let coupon: (CouponLike & { _id: unknown }) | null = null;
  if (input.couponCode) {
    const couponDoc = await Coupon.findOne({ code: input.couponCode.toUpperCase() }).lean();
    if (!couponDoc) throw ApiError.badRequest('Coupon code is invalid');
    const check = checkCoupon(couponDoc as CouponLike);
    if (!check.valid) throw ApiError.badRequest(`Coupon cannot be applied (${check.reason})`);
    if ((couponDoc.minAmount ?? 0) > puja.price) {
      throw ApiError.badRequest(`Coupon requires a minimum booking amount of ₹${couponDoc.minAmount}`);
    }
    coupon = couponDoc as unknown as CouponLike & { _id: unknown };
  }

  const pricing = calculatePricing({
    pujaPrice: puja.price,
    pujaAdvanceAmount: puja.advanceAmount,
    advancePercentage,
    paymentMode: input.paymentMode,
    coupon: coupon as CouponLike | null,
  });

  let customer;
  try {
    customer = await Customer.findOneAndUpdate(
      { phone: input.devotee.phone, isDeleted: false },
      {
        $set: {
          name: input.devotee.name,
          email: input.devotee.email,
          city: input.devotee.city,
          state: input.devotee.state,
          country: input.devotee.country,
          gotra: input.devotee.gotra,
          ...(userId ? { userId } : {}),
        },
        $setOnInsert: { totalBookings: 0 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    const duplicate =
      typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
    if (!duplicate) throw error;
    // Concurrent upsert for the same phone: use the winner's document.
    customer = await Customer.findOne({ phone: input.devotee.phone });
  }
  if (!customer) throw ApiError.internal('Could not resolve customer');

  let couponIncremented = false;
  if (coupon) {
    // Per-devotee limit: count this customer's live bookings with the coupon.
    const priorUses = await Booking.countDocuments({
      customer: customer._id,
      coupon: coupon._id,
      isDeleted: false,
      status: { $nin: ['cancelled', 'rejected', 'refunded'] },
    });
    if (priorUses >= (coupon.perUserLimit ?? 1)) {
      throw ApiError.badRequest('Coupon usage limit reached for this devotee', undefined, 'COUPON_USER_LIMIT');
    }
    const updated = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        isActive: true,
        $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
      },
      { $inc: { usedCount: 1 } },
    );
    if (!updated) throw ApiError.badRequest('Coupon has reached its usage limit');
    couponIncremented = true;
  }

  try {
    await reserveSlot(input.muhuratDateId, input.timeSlotId);
  } catch (error) {
    if (couponIncremented && coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
    throw error;
  }

  const requiresOnlinePayment = isPaymentsConfigured() && pricing.totalAmount > 0 && !puja.priceOnRequest;
  const initialStatus: BookingStatus = requiresOnlinePayment ? 'pending_payment' : 'pending_verification';

  let booking;
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        booking = await Booking.create({
          bookingId: generateBookingId(),
          customer: customer._id,
          user: userId ?? null,
          puja: puja._id,
          muhuratDate: muhurat._id,
          timeSlot: slot._id,
          pujaDate: muhurat.date,
          slotStartTime: slot.startTime,
          slotEndTime: slot.endTime,
          devotee: input.devotee,
          amount: {
            pujaPrice: pricing.pujaPrice,
            couponDiscount: pricing.couponDiscount,
            totalAmount: pricing.totalAmount,
            advanceAmount: pricing.advanceAmount,
            paidAmount: 0,
            balanceAmount: pricing.totalAmount,
            paymentMode: pricing.paymentMode,
            currency: 'INR',
          },
          coupon: coupon?._id ?? null,
          status: initialStatus,
          paymentStatus: 'unpaid',
          source: 'website',
        });
        break;
      } catch (error) {
        const duplicate =
          typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
        if (!duplicate || attempt === 4) throw error;
      }
    }
  } catch (error) {
    await releaseSlot(input.muhuratDateId, input.timeSlotId);
    if (couponIncremented && coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
    throw error;
  }

  if (!booking) throw ApiError.internal('Could not create booking');

  await Customer.updateOne(
    { _id: customer._id },
    { $inc: { totalBookings: 1 }, $set: { lastBookingAt: new Date() } },
  );

  await BookingHistory.create({
    booking: booking._id,
    action: 'booking_created',
    fromStatus: '',
    toStatus: initialStatus,
    note: '',
    actorLabel: userId ? 'customer' : 'guest',
    metadata: { pujaPrice: pricing.pujaPrice, couponDiscount: pricing.couponDiscount },
  });

  try {
    await notifyBookingEvent({
      event: 'booking_received',
      locale: input.devotee.locale,
      customer: { id: String(customer._id), name: input.devotee.name, email: input.devotee.email, phone: input.devotee.phone },
      booking: { id: String(booking._id), bookingId: booking.bookingId },
      pujaName: puja.name.en,
      date: formatDate(muhurat.date),
      time: `${slot.startTime} - ${slot.endTime}`,
      amount: `₹${pricing.totalAmount}`,
    });
  } catch (error) {
    logger.warn('Booking notification failed', error instanceof Error ? { name: error.name } : undefined);
  }

  return booking;
}

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  new: ['pending_verification', 'pending_payment', 'rejected', 'cancelled'],
  pending_verification: ['confirmed', 'rejected', 'cancelled', 'pending_payment'],
  pending_payment: ['pending_verification', 'confirmed', 'cancelled', 'rejected'],
  confirmed: ['completed', 'cancelled', 'reschedule_requested', 'refund_pending'],
  reschedule_requested: ['confirmed', 'cancelled'],
  completed: ['refund_pending'],
  rejected: [],
  cancelled: ['refund_pending'],
  refund_pending: ['refunded', 'cancelled'],
  refunded: [],
};

export function assertTransitionAllowed(from: BookingStatus, to: BookingStatus): void {
  if (from === to) return;
  if (!ALLOWED_TRANSITIONS[from]?.includes(to)) {
    throw ApiError.badRequest(`Cannot change booking status from ${from} to ${to}`, undefined, 'INVALID_STATUS_TRANSITION');
  }
}

/**
 * Frees the seat/day capacity for a booking exactly once. The claim is atomic so
 * concurrent admin actions or payment webhooks cannot decrement counters twice.
 */
export async function releaseBookingCapacity(bookingId: string): Promise<boolean> {
  const booking = await Booking.findOne({ _id: bookingId, capacityReleased: false })
    .select('muhuratDate timeSlot')
    .lean();
  if (!booking) return false;

  const claimed = await Booking.findOneAndUpdate(
    { _id: bookingId, capacityReleased: false },
    { $set: { capacityReleased: true } },
  );
  if (!claimed) return false;

  try {
    await releaseSlot(String(booking.muhuratDate), String(booking.timeSlot));
    return true;
  } catch (error) {
    await Booking.updateOne({ _id: bookingId }, { $set: { capacityReleased: false } });
    throw error;
  }
}

export interface ActorInfo {
  id?: string;
  label: string;
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
  actor: ActorInfo,
  note = '',
) {
  const booking = await Booking.findOne({ _id: bookingId, isDeleted: false }).populate('puja', 'name slug price');
  if (!booking) throw ApiError.notFound('Booking not found');

  const from = booking.status as BookingStatus;
  assertTransitionAllowed(from, status);

  if (status === 'confirmed' && isPaymentsConfigured() && booking.amount.paidAmount < booking.amount.advanceAmount) {
    throw ApiError.badRequest(
      'The required advance payment has not been received yet',
      undefined,
      'PAYMENT_REQUIRED',
    );
  }

  if (!canHoldCapacity(status) && canHoldCapacity(from)) {
    await releaseBookingCapacity(String(booking._id));
    booking.capacityReleased = true;
  }

  booking.status = status;
  if (status === 'refunded') booking.paymentStatus = 'refunded';
  if (status === 'refund_pending') booking.paymentStatus = 'refund_pending';
  await booking.save();

  await BookingHistory.create({
    booking: booking._id,
    action: 'status_changed',
    fromStatus: from,
    toStatus: status,
    note,
    ...(actor.id ? { actor: actor.id } : {}),
    actorLabel: actor.label,
  });

  if (status === 'confirmed' || status === 'cancelled' || status === 'completed') {
    const puja = booking.puja as unknown as { name: { en: string } };
    try {
      await notifyBookingEvent({
        event: status === 'confirmed' ? 'booking_confirmed' : 'booking_cancelled',
        locale: booking.devotee.locale as 'en' | 'hi',
        customer: {
          id: String(booking.customer),
          name: booking.devotee.name,
          email: booking.devotee.email,
          phone: booking.devotee.phone,
        },
        booking: { id: String(booking._id), bookingId: booking.bookingId },
        pujaName: puja?.name?.en ?? '',
        date: formatDate(booking.pujaDate),
        time: `${booking.slotStartTime} - ${booking.slotEndTime}`,
        amount: `₹${booking.amount.totalAmount}`,
      });
    } catch (error) {
      logger.warn('Status notification failed', error instanceof Error ? { name: error.name } : undefined);
    }
  }

  return booking;
}

export async function requestCancellation(bookingId: string, phone: string, reason: string) {
  const booking = await Booking.findOne({
    _id: bookingId,
    isDeleted: false,
    'devotee.phone': phone,
  });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (['cancelled', 'rejected', 'completed', 'refunded'].includes(booking.status)) {
    throw ApiError.badRequest('This booking cannot be cancelled');
  }
  await BookingHistory.create({
    booking: booking._id,
    action: 'cancellation_requested',
    fromStatus: booking.status,
    toStatus: booking.status,
    note: reason,
    actorLabel: 'customer',
  });
  return booking;
}

export async function requestReschedule(
  bookingId: string,
  phone: string,
  input: { requestedDate?: Date; requestedTimeSlot?: string; reason: string },
) {
  const booking = await Booking.findOne({ _id: bookingId, isDeleted: false, 'devotee.phone': phone });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!['confirmed', 'pending_verification', 'reschedule_requested'].includes(booking.status)) {
    throw ApiError.badRequest('This booking cannot be rescheduled in its current state');
  }
  if (input.requestedTimeSlot) {
    const slot = await TimeSlot.findById(input.requestedTimeSlot).lean();
    if (!slot || !slot.isActive) throw ApiError.badRequest('Requested time slot is not available');
  }
  booking.rescheduleRequest = {
    requestedDate: input.requestedDate ?? null,
    requestedTimeSlot: input.requestedTimeSlot ? new Types.ObjectId(input.requestedTimeSlot) : null,
    reason: input.reason,
    requestedAt: new Date(),
    status: 'pending',
  };
  booking.status = 'reschedule_requested';
  await booking.save();
  await BookingHistory.create({
    booking: booking._id,
    action: 'reschedule_requested',
    fromStatus: 'confirmed',
    toStatus: 'reschedule_requested',
    note: input.reason,
    actorLabel: 'customer',
  });
  return booking;
}

export async function approveReschedule(bookingId: string, newSlotId: string, actor: ActorInfo, note = '') {
  const booking = await Booking.findOne({ _id: bookingId, isDeleted: false });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== 'reschedule_requested') throw ApiError.badRequest('No reschedule request is pending');

  const newSlot = await TimeSlot.findOne({ _id: newSlotId, isActive: true }).lean();
  if (!newSlot) throw ApiError.notFound('Time slot not found');

  await moveSlot(
    String(booking.muhuratDate),
    String(booking.timeSlot),
    String(newSlot.muhuratDate),
    String(newSlot._id),
  );

  booking.timeSlot = newSlot._id;
  booking.muhuratDate = newSlot.muhuratDate;
  const muhurat = await MuhuratDate.findById(newSlot.muhuratDate).lean();
  booking.pujaDate = muhurat?.date ?? booking.pujaDate;
  booking.slotStartTime = newSlot.startTime;
  booking.slotEndTime = newSlot.endTime;
  booking.status = 'confirmed';
  if (!booking.rescheduleRequest) throw ApiError.badRequest('No reschedule request is pending');
  booking.rescheduleRequest.status = 'approved';
  await booking.save();

  await BookingHistory.create({
    booking: booking._id,
    action: 'reschedule_approved',
    fromStatus: 'reschedule_requested',
    toStatus: 'confirmed',
    note,
    ...(actor.id ? { actor: actor.id } : {}),
    actorLabel: actor.label,
  });

  return booking;
}

export async function rejectReschedule(bookingId: string, actor: ActorInfo, note = '') {
  const booking = await Booking.findOne({ _id: bookingId, isDeleted: false });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== 'reschedule_requested') throw ApiError.badRequest('No reschedule request is pending');
  if (!booking.rescheduleRequest) throw ApiError.badRequest('No reschedule request is pending');
  booking.rescheduleRequest.status = 'rejected';
  booking.status = 'confirmed';
  await booking.save();
  await BookingHistory.create({
    booking: booking._id,
    action: 'reschedule_rejected',
    fromStatus: 'reschedule_requested',
    toStatus: 'confirmed',
    note,
    ...(actor.id ? { actor: actor.id } : {}),
    actorLabel: actor.label,
  });
  return booking;
}

/** Applies a verified payment to a booking. Called only after signature verification. */
export async function applyPaymentToBooking(bookingId: string, amount: number, mode: 'advance' | 'full') {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');
  booking.amount.paidAmount = Math.min(booking.amount.totalAmount, booking.amount.paidAmount + amount);
  booking.amount.balanceAmount = Math.max(0, booking.amount.totalAmount - booking.amount.paidAmount);
  booking.amount.paymentMode = mode;
  booking.paymentStatus = booking.amount.balanceAmount <= 0 ? 'paid' : 'advance_paid';
  if (['new', 'pending_payment'].includes(booking.status)) booking.status = 'pending_verification';
  await booking.save();

  await BookingHistory.create({
    booking: booking._id,
    action: 'payment_received',
    fromStatus: 'pending_payment',
    toStatus: booking.status,
    note: `₹${amount} (${mode})`,
    actorLabel: 'razorpay',
  });
  return booking;
}

/** Sanitised booking view for guests and customers - never exposes admin data. */
export function toPublicBooking(booking: Record<string, unknown>) {
  return {
    id: String(booking._id),
    bookingId: booking.bookingId,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    puja: booking.puja,
    pujaDate: booking.pujaDate,
    slotStartTime: booking.slotStartTime,
    slotEndTime: booking.slotEndTime,
    devotee: booking.devotee,
    amount: booking.amount,
    rescheduleRequest: booking.rescheduleRequest,
    createdAt: booking.createdAt,
  };
}
