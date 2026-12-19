import type { Request, Response } from 'express';
import { ADMIN_ROLES, PERMISSIONS, ROLE_PERMISSIONS } from '@pandit/shared';
import { User } from '../models/User';
import { Role, Permission } from '../models/Role';
import { AuditLog } from '../models/AuditLog';
import { Booking } from '../models/Booking';
import { Customer } from '../models/Customer';
import { MuhuratDate } from '../models/MuhuratDate';
import { WebsiteSettings } from '../models/WebsiteSettings';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';
import { isPaymentsConfigured } from '../integrations/razorpay';
import { isEmailConfigured } from '../integrations/email';
import { isWhatsAppConfigured } from '../integrations/whatsapp';
import { isCloudinaryConfigured } from '../integrations/cloudinary';

/* ------------------------------- admin users ------------------------------ */

export const listAdminUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = { isDeleted: false, role: { $ne: 'customer' } };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ name: { $regex: safe, $options: 'i' } }, { email: { $regex: safe, $options: 'i' } }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

export const createAdminUser = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role, phone } = req.body as {
    name: string;
    email: string;
    password: string;
    role: string;
    phone?: string;
  };
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  const user = await User.create({ name, email, passwordHash: password, role, phone: phone ?? '', status: 'active' });
  await recordAudit(req, { action: 'create', resource: 'admin_user', resourceId: String(user._id), after: { email, role } });
  sendSuccess(res, { id: String(user._id), name: user.name, email: user.email, role: user.role }, { status: 201, message: 'Admin user created' });
});

async function activeSuperAdmins(excludeId?: string): Promise<number> {
  return User.countDocuments({
    role: 'super_admin',
    status: 'active',
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
}

export const updateAdminUser = asyncHandler(async (req: Request, res: Response) => {
  const target = await User.findOne({ _id: req.params.id, isDeleted: false, role: { $ne: 'customer' } });
  if (!target) throw ApiError.notFound('Admin user not found');
  const body = req.body as { name?: string; role?: string; status?: 'active' | 'disabled'; phone?: string };

  if (String(target._id) === req.user?.id && (body.status === 'disabled' || (body.role && body.role !== 'super_admin' && target.role === 'super_admin'))) {
    throw ApiError.badRequest('You cannot disable or demote your own account', undefined, 'SELF_LOCKOUT');
  }
  if (target.role === 'super_admin' && body.role && body.role !== 'super_admin') {
    if ((await activeSuperAdmins(String(target._id))) === 0) {
      throw ApiError.badRequest('At least one active super admin must remain', undefined, 'LAST_SUPER_ADMIN');
    }
  }
  if (target.role === 'super_admin' && body.status === 'disabled') {
    if ((await activeSuperAdmins(String(target._id))) === 0) {
      throw ApiError.badRequest('At least one active super admin must remain', undefined, 'LAST_SUPER_ADMIN');
    }
  }

  const before = { role: target.role, status: target.status, name: target.name };
  Object.assign(target, body);
  if (body.status === 'disabled') target.refreshTokenHash = null;
  await target.save();
  await recordAudit(req, { action: 'update', resource: 'admin_user', resourceId: String(target._id), before, after: body });
  sendSuccess(res, { id: String(target._id), name: target.name, email: target.email, role: target.role, status: target.status }, { message: 'Admin user updated' });
});

export const resetAdminUserPassword = asyncHandler(async (req: Request, res: Response) => {
  const target = await User.findOne({ _id: req.params.id, isDeleted: false });
  if (!target) throw ApiError.notFound('User not found');
  target.passwordHash = (req.body as { password: string }).password;
  target.refreshTokenHash = null;
  await target.save();
  await recordAudit(req, { action: 'reset_password', resource: 'admin_user', resourceId: String(target._id) });
  sendSuccess(res, { id: String(target._id) }, { message: 'Password reset. The user must sign in again.' });
});

/* ------------------------------ roles & perms ----------------------------- */

export const listRoles = asyncHandler(async (_req: Request, res: Response) => {
  const stored = await Role.find().sort({ name: 1 }).lean();
  if (stored.length > 0) {
    sendSuccess(res, stored);
    return;
  }
  sendSuccess(
    res,
    ADMIN_ROLES.map((role) => ({ name: role, permissions: ROLE_PERMISSIONS[role] })),
  );
});

export const listPermissions = asyncHandler(async (_req: Request, res: Response) => {
  const stored = await Permission.find().sort({ group: 1, key: 1 }).lean();
  sendSuccess(res, stored.length ? stored : Object.values(PERMISSIONS).map((key) => ({ key })));
});

/* -------------------------------- audit logs ------------------------------ */

export const listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.action === 'string' && req.query.action) filter.action = req.query.action;
  if (typeof req.query.resource === 'string' && req.query.resource) filter.resource = req.query.resource;
  if (typeof req.query.actor === 'string' && req.query.actor) {
    filter.actorEmail = { $regex: req.query.actor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safe = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { actorEmail: { $regex: safe, $options: 'i' } },
      { action: { $regex: safe, $options: 'i' } },
      { resource: { $regex: safe, $options: 'i' } },
      { resourceId: { $regex: safe, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});

/* --------------------------------- settings ------------------------------- */

export const getAdminSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await WebsiteSettings.findOne({ key: 'site' }).lean();
  sendSuccess(res, settings);
});

function flatten(input: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(output, flatten(value as Record<string, unknown>, `${prefix}${key}.`));
    } else {
      output[`${prefix}${key}`] = value;
    }
  }
  return output;
}

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const before = await WebsiteSettings.findOne({ key: 'site' }).lean();
  const flat = flatten(req.body as Record<string, unknown>);
  const settings = await WebsiteSettings.findOneAndUpdate(
    { key: 'site' },
    { $set: flat },
    { new: true, upsert: true, runValidators: true },
  ).lean();
  await recordAudit(req, { action: 'update', resource: 'settings', resourceId: 'site', before, after: req.body });
  sendSuccess(res, settings, { message: 'Settings saved' });
});

export const getPublicSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await WebsiteSettings.findOne({ key: 'site' }).lean();
  const business = settings?.business;
  sendSuccess(res, {
    business: {
      name: business?.name ?? { en: 'Pandit Ji Puja Services', hi: 'पंडित जी पूजा सेवाएँ' },
      tagline: business?.tagline ?? { en: '', hi: '' },
      phone: business?.phone ?? '',
      whatsapp: business?.whatsapp ?? '',
      email: business?.email ?? '',
      address: business?.address ?? { en: '', hi: '' },
      mapsUrl: business?.mapsUrl ?? '',
      workingHours: business?.workingHours ?? { en: '', hi: '' },
      social: business?.social ?? {},
    },
    announcement: settings?.announcement?.enabled
      ? { enabled: true, text: settings.announcement.text, link: settings.announcement.link }
      : { enabled: false, text: { en: '', hi: '' }, link: '' },
    booking: {
      advancePercentage: settings?.booking?.advancePercentage ?? 30,
      allowGuestCheckout: settings?.booking?.allowGuestCheckout ?? true,
      cancellationPolicy: settings?.booking?.cancellationPolicy ?? { en: '', hi: '' },
      maxDevoteesPerBooking: settings?.booking?.maxDevoteesPerBooking ?? 20,
    },
    analytics: {
      googleAnalyticsId: settings?.analytics?.googleAnalyticsId ?? '',
      searchConsoleVerification: settings?.analytics?.searchConsoleVerification ?? '',
    },
    integrations: {
      payments: isPaymentsConfigured(),
      email: isEmailConfigured(),
      whatsapp: isWhatsAppConfigured(),
    },
  });
});

export const getIntegrationStatus = asyncHandler(async (_req: Request, res: Response) => {
  sendSuccess(res, {
    razorpay: {
      configured: isPaymentsConfigured(),
      label: 'Razorpay payments',
      envKeys: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
    },
    email: {
      configured: isEmailConfigured(),
      label: 'Email (Resend or SMTP)',
      envKeys: ['RESEND_API_KEY or SMTP_HOST', 'EMAIL_FROM'],
    },
    whatsapp: {
      configured: isWhatsAppConfigured(),
      label: 'WhatsApp Business Platform',
      envKeys: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'],
    },
    cloudinary: {
      configured: isCloudinaryConfigured(),
      label: 'Cloudinary media storage',
      envKeys: ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'],
    },
  });
});

/* --------------------------------- reports -------------------------------- */

function rangeFilter(req: Request): Record<string, Date> {
  const filter: Record<string, Date> = {};
  if (req.query.from) filter.$gte = new Date(String(req.query.from));
  if (req.query.to) filter.$lte = new Date(String(req.query.to));
  return filter;
}

export const dashboardReport = asyncHandler(async (req: Request, res: Response) => {
  const dateFilter = rangeFilter(req);
  const range = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [
    statusCounts,
    totalBookings,
    todayBookings,
    revenueAgg,
    pendingPayments,
    upcomingDates,
    recentBookings,
    recentCustomers,
    recentActivities,
    monthly,
    pujaDistribution,
    statusDistribution,
  ] = await Promise.all([
    Booking.aggregate([{ $match: { isDeleted: false } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.countDocuments({ isDeleted: false }),
    Booking.countDocuments({ isDeleted: false, createdAt: { $gte: todayStart, $lt: todayEnd } }),
    Booking.aggregate([
      {
        $match: {
          isDeleted: false,
          status: { $nin: ['cancelled', 'rejected', 'refunded'] },
          paymentStatus: { $in: ['advance_paid', 'paid'] },
          ...range,
        },
      },
      { $group: { _id: null, total: { $sum: '$amount.paidAmount' } } },
    ]),
    Booking.countDocuments({
      isDeleted: false,
      paymentStatus: 'unpaid',
      status: { $in: ['new', 'pending_verification', 'pending_payment'] },
    }),
    MuhuratDate.countDocuments({ isDeleted: false, isPublished: true, date: { $gte: todayStart } }),
    Booking.find({ isDeleted: false })
      .populate('puja', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Customer.find({ isDeleted: false }).sort({ createdAt: -1 }).limit(6).lean(),
    AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    Booking.aggregate([
      { $match: { isDeleted: false, ...range } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          bookings: { $sum: 1 },
          revenue: { $sum: '$amount.paidAmount' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Booking.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$puja', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
      { $lookup: { from: 'pujas', localField: '_id', foreignField: '_id', as: 'puja' } },
      { $unwind: { path: '$puja', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, name: '$puja.name', slug: '$puja.slug', count: 1 } },
    ]),
    Booking.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const counts = Object.fromEntries(statusCounts.map((entry) => [entry._id, entry.count]));
  sendSuccess(res, {
    summary: {
      totalBookings,
      todayBookings,
      pendingBookings: (counts.new ?? 0) + (counts.pending_verification ?? 0) + (counts.pending_payment ?? 0),
      confirmedBookings: counts.confirmed ?? 0,
      completedBookings: counts.completed ?? 0,
      cancelledBookings: (counts.cancelled ?? 0) + (counts.rejected ?? 0),
      totalRevenue: revenueAgg[0]?.total ?? 0,
      pendingPayments,
      upcomingPujaDates: upcomingDates,
    },
    recentBookings,
    recentCustomers,
    recentActivities,
    charts: { monthly, pujaDistribution, statusDistribution },
  });
});

export const revenueReport = asyncHandler(async (req: Request, res: Response) => {
  const dateFilter = rangeFilter(req);
  const match = {
    isDeleted: false,
    ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
  };
  const [payments, refunds, byPuja] = await Promise.all([
    Booking.aggregate([
      { $match: { ...match, paymentStatus: { $in: ['advance_paid', 'paid'] } } },
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$amount.paidAmount' } } },
    ]),
    Booking.aggregate([
      { $match: { ...match, paymentStatus: { $in: ['refund_pending', 'refunded'] } } },
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$amount.paidAmount' } } },
    ]),
    Booking.aggregate([
      { $match: { ...match, paymentStatus: { $in: ['advance_paid', 'paid'] } } },
      { $group: { _id: '$puja', amount: { $sum: '$amount.paidAmount' }, count: { $sum: 1 } } },
      { $sort: { amount: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'pujas', localField: '_id', foreignField: '_id', as: 'puja' } },
      { $unwind: { path: '$puja', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, puja: '$puja.name', amount: 1, count: 1 } },
    ]),
  ]);
  sendSuccess(res, { payments, refunds, byPuja });
});
