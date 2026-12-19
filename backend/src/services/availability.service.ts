import type { MuhuratStatus } from '@pandit/shared';
import { MuhuratDate } from '../models/MuhuratDate';
import { TimeSlot } from '../models/TimeSlot';
import { ApiError } from '../utils/ApiError';

export interface CalendarSlot {
  id: string;
  startTime: string;
  endTime: string;
  label: { en: string; hi: string };
  capacity: number;
  bookedCount: number;
  remaining: number;
}

export interface CalendarDay {
  id: string;
  date: string;
  tithi: { en: string; hi: string };
  nakshatra: { en: string; hi: string };
  festival: { en: string; hi: string };
  muhuratStart: string;
  muhuratEnd: string;
  status: MuhuratStatus;
  displayStatus: MuhuratStatus;
  isSpecial: boolean;
  isBlocked: boolean;
  capacity: number;
  bookedCount: number;
  remaining: number;
  instructions: { en: string; hi: string };
  supportedPujas: { id: string; slug: string; name: { en: string; hi: string } }[];
  slots: CalendarSlot[];
  bookable: boolean;
}

/** Normalises a date to UTC midnight so calendar queries are timezone independent. */
export function toDayStart(input: Date | string): Date {
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function monthRange(year: number, month: number): { from: Date; to: Date } {
  const from = new Date(Date.UTC(year, month - 1, 1));
  const to = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { from, to };
}

interface MuhuratLike {
  _id: unknown;
  date: Date;
  tithi?: { en?: string; hi?: string };
  nakshatra?: { en?: string; hi?: string };
  festival?: { en?: string; hi?: string };
  muhuratStart?: string;
  muhuratEnd?: string;
  status: MuhuratStatus;
  isSpecial: boolean;
  isBlocked: boolean;
  capacity: number;
  bookedCount: number;
  instructions?: { en?: string; hi?: string };
  supportedPujas?: { _id: unknown; slug: string; name: { en: string; hi: string } }[];
}

interface SlotLike {
  _id: unknown;
  muhuratDate: unknown;
  startTime: string;
  endTime: string;
  label?: { en?: string; hi?: string };
  capacity: number;
  bookedCount: number;
}

function bilingual(value?: { en?: string; hi?: string }): { en: string; hi: string } {
  return { en: value?.en ?? '', hi: value?.hi ?? '' };
}

function mapSlot(slot: SlotLike): CalendarSlot {
  return {
    id: String(slot._id),
    startTime: slot.startTime,
    endTime: slot.endTime,
    label: bilingual(slot.label),
    capacity: slot.capacity,
    bookedCount: slot.bookedCount,
    remaining: Math.max(0, slot.capacity - slot.bookedCount),
  };
}

export function mapDay(muhurat: MuhuratLike, slots: SlotLike[]): CalendarDay {
  const activeSlots = slots.map(mapSlot);
  const remaining = Math.max(0, muhurat.capacity - muhurat.bookedCount);
  const hasFreeSlot = activeSlots.some((slot) => slot.remaining > 0);
  const notPast = toDayStart(muhurat.date) >= toDayStart(new Date());

  let displayStatus: MuhuratStatus;
  if (muhurat.isBlocked || muhurat.status === 'unavailable') displayStatus = 'unavailable';
  else if (remaining <= 0 || !hasFreeSlot) displayStatus = 'fully_booked';
  else if (muhurat.isSpecial || muhurat.status === 'special') displayStatus = 'special';
  else displayStatus = 'available';

  return {
    id: String(muhurat._id),
    date: toDayStart(muhurat.date).toISOString().slice(0, 10),
    tithi: bilingual(muhurat.tithi),
    nakshatra: bilingual(muhurat.nakshatra),
    festival: bilingual(muhurat.festival),
    muhuratStart: muhurat.muhuratStart ?? '',
    muhuratEnd: muhurat.muhuratEnd ?? '',
    status: muhurat.status,
    displayStatus,
    isSpecial: muhurat.isSpecial,
    isBlocked: muhurat.isBlocked,
    capacity: muhurat.capacity,
    bookedCount: muhurat.bookedCount,
    remaining,
    instructions: bilingual(muhurat.instructions),
    supportedPujas: (muhurat.supportedPujas ?? []).map((puja) => ({
      id: String(puja._id),
      slug: puja.slug,
      name: puja.name,
    })),
    slots: activeSlots,
    bookable: displayStatus !== 'unavailable' && displayStatus !== 'fully_booked' && notPast && hasFreeSlot,
  };
}

export async function getCalendar(
  year: number,
  month: number,
  options: { pujaId?: string; publicOnly: boolean },
): Promise<CalendarDay[]> {
  const { from, to } = monthRange(year, month);
  const filter: Record<string, unknown> = { date: { $gte: from, $lte: to }, isDeleted: false };
  if (options.publicOnly) filter.isPublished = true;
  if (options.pujaId) filter.$or = [{ supportedPujas: options.pujaId }, { supportedPujas: { $size: 0 } }];

  const muhurats = await MuhuratDate.find(filter)
    .populate('supportedPujas', 'slug name')
    .sort({ date: 1 })
    .lean();

  const ids = muhurats.map((item) => item._id);
  const slots = await TimeSlot.find({ muhuratDate: { $in: ids }, isActive: true }).sort({ startTime: 1 }).lean();
  const slotsByDate = new Map<string, SlotLike[]>();
  for (const slot of slots) {
    const key = String(slot.muhuratDate);
    const list = slotsByDate.get(key) ?? [];
    list.push(slot as unknown as SlotLike);
    slotsByDate.set(key, list);
  }

  return muhurats.map((item) => mapDay(item as unknown as MuhuratLike, slotsByDate.get(String(item._id)) ?? []));
}

export async function getMuhuratDetail(id: string, publicOnly: boolean): Promise<CalendarDay> {
  const filter: Record<string, unknown> = { _id: id, isDeleted: false };
  if (publicOnly) filter.isPublished = true;
  const muhurat = await MuhuratDate.findOne(filter).populate('supportedPujas', 'slug name').lean();
  if (!muhurat) throw ApiError.notFound('Muhurat date not found');
  const slots = await TimeSlot.find({ muhuratDate: muhurat._id, isActive: true }).sort({ startTime: 1 }).lean();
  return mapDay(muhurat as unknown as MuhuratLike, slots as unknown as SlotLike[]);
}

/**
 * Atomically reserves one slot and one day seat. Uses conditional $inc updates
 * so two simultaneous requests can never overbook (MongoDB standalone-safe,
 * no multi-document transaction required).
 */
export async function reserveSlot(
  muhuratDateId: string,
  timeSlotId: string,
): Promise<{ slotId: string; dateId: string }> {
  const slot = await TimeSlot.findOneAndUpdate(
    {
      _id: timeSlotId,
      muhuratDate: muhuratDateId,
      isActive: true,
      $expr: { $lt: ['$bookedCount', '$capacity'] },
    },
    { $inc: { bookedCount: 1 } },
    { new: true },
  );
  if (!slot) throw ApiError.conflict('This time slot is no longer available', 'SLOT_FULL');

  const day = await MuhuratDate.findOneAndUpdate(
    {
      _id: muhuratDateId,
      isPublished: true,
      isBlocked: false,
      isDeleted: false,
      status: { $in: ['available', 'special'] },
      $expr: { $lt: ['$bookedCount', '$capacity'] },
    },
    { $inc: { bookedCount: 1 } },
    { new: true },
  );

  if (!day) {
    await TimeSlot.updateOne({ _id: slot._id, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } });
    throw ApiError.conflict('This date is no longer available', 'DATE_FULL');
  }

  return { slotId: String(slot._id), dateId: String(day._id) };
}

export async function releaseSlot(muhuratDateId: string, timeSlotId: string): Promise<void> {
  await Promise.all([
    TimeSlot.updateOne({ _id: timeSlotId, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } }),
    MuhuratDate.updateOne({ _id: muhuratDateId, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } }),
  ]);
}

/** Moves a reservation to a new slot/date, releasing the old one only after success. */
export async function moveSlot(
  oldDateId: string,
  oldSlotId: string,
  newDateId: string,
  newSlotId: string,
): Promise<void> {
  await reserveSlot(newDateId, newSlotId);
  await releaseSlot(oldDateId, oldSlotId);
}
