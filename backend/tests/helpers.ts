import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { User } from '../src/models/User';
import { Puja } from '../src/models/Puja';
import { PujaCategory } from '../src/models/PujaCategory';
import { MuhuratDate } from '../src/models/MuhuratDate';
import { TimeSlot } from '../src/models/TimeSlot';

export interface Fixture {
  categoryId: string;
  pujaId: string;
  muhuratDateId: string;
  timeSlotId: string;
}

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}${counter}-${Date.now()}`;
}

/** Distinct day offsets per fixture keep the unique date index happy. */
let fixtureOffset = 0;
function nextDayOffset(base: number): number {
  fixtureOffset += 1;
  // Preserve the sign: past fixtures must stay in the past.
  return base >= 0 ? base + fixtureOffset : base - fixtureOffset;
}

export async function createUser(role: string, password = 'Password123!') {
  const email = `${unique('user')}@example.com`;
  const user = await User.create({
    name: `Test ${role}`,
    email,
    passwordHash: password,
    role,
    status: 'active',
  });
  return { user, email, password };
}

export async function login(app: Express, email: string, password: string, scope?: 'admin' | 'customer') {
  const response = await request(app).post('/api/v1/auth/login').send({ email, password, ...(scope ? { scope } : {}) });
  return response;
}

export async function adminToken(app: Express, role = 'super_admin'): Promise<string> {
  const { email, password } = await createUser(role);
  const response = await login(app, email, password, 'admin');
  if (response.status !== 200) throw new Error(`Login failed: ${JSON.stringify(response.body)}`);
  return response.body.data.accessToken as string;
}

export async function createFixture(overrides: {
  price?: number;
  advanceAmount?: number;
  slotCapacity?: number;
  dayCapacity?: number;
  daysFromNow?: number;
  published?: boolean;
  dateStatus?: string;
} = {}): Promise<Fixture> {
  const category = await PujaCategory.create({
    name: { en: unique('Category '), hi: 'श्रेणी' },
    slug: unique('category-').toLowerCase(),
  });
  const puja = await Puja.create({
    name: { en: unique('Puja '), hi: 'पूजा' },
    slug: unique('puja-').toLowerCase(),
    category: category._id,
    shortDescription: { en: 'Short description', hi: 'संक्षिप्त विवरण' },
    description: { en: 'Full description', hi: 'पूर्ण विवरण' },
    durationMinutes: 60,
    price: overrides.price ?? 1100,
    advanceAmount: overrides.advanceAmount ?? 500,
    isPublished: overrides.published ?? true,
  });

  const date = new Date();
  date.setUTCDate(date.getUTCDate() + nextDayOffset(overrides.daysFromNow ?? 10));
  date.setUTCHours(0, 0, 0, 0);

  const muhurat = await MuhuratDate.create({
    date,
    capacity: overrides.dayCapacity ?? 5,
    bookedCount: 0,
    status: overrides.dateStatus ?? 'available',
    isPublished: true,
    supportedPujas: [puja._id],
    muhuratStart: '08:00',
    muhuratEnd: '12:00',
    tithi: { en: 'Sample Tithi', hi: 'नमूना तिथि' },
  });

  const slot = await TimeSlot.create({
    muhuratDate: muhurat._id,
    startTime: '08:00',
    endTime: '10:00',
    capacity: overrides.slotCapacity ?? 2,
  });

  return {
    categoryId: String(category._id),
    pujaId: String(puja._id),
    muhuratDateId: String(muhurat._id),
    timeSlotId: String(slot._id),
  };
}

export function bookingPayload(fixture: Fixture, overrides: Record<string, unknown> = {}) {
  return {
    pujaId: fixture.pujaId,
    muhuratDateId: fixture.muhuratDateId,
    timeSlotId: fixture.timeSlotId,
    devotee: {
      name: 'Test Devotee',
      email: 'devotee@example.com',
      phone: '+919876543210',
      country: 'India',
      state: 'Maharashtra',
      city: 'Nashik',
      gotra: 'Kashyap',
      numberOfDevotees: 2,
      requirements: '',
      specialInstructions: '',
      locale: 'en',
    },
    paymentMode: 'advance',
    termsAccepted: true,
    ...overrides,
  };
}

export function razorpaySignature(orderId: string, paymentId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}
