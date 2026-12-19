import { Router } from 'express';
import { PERMISSIONS } from '@pandit/shared';
import {
  adminApproveReschedule,
  adminGetBooking,
  adminListBookings,
  adminRejectReschedule,
  adminUpdateBookingNotes,
  adminUpdateBookingStatus,
  cancelBookingRequest,
  createBookingHandler,
  lookupBooking,
  myBookingDetail,
  myBookings,
  rescheduleBookingRequest,
} from '../controllers/booking.controller';
import { optionalAuth, protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  cancelBookingSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  lookupBookingSchema,
  rescheduleRequestSchema,
  updateBookingNotesSchema,
  updateBookingStatusSchema,
} from '../validators/booking.validators';
import { approveRescheduleSchema } from '../validators/booking.validators';
import { z } from 'zod';

export const bookingRouter = Router();

// Public / customer
bookingRouter.post('/', optionalAuth, validate({ body: createBookingSchema }), createBookingHandler);
bookingRouter.post('/lookup', validate({ body: lookupBookingSchema }), lookupBooking);
bookingRouter.get('/my', protect, myBookings);
bookingRouter.get('/my/:id', protect, myBookingDetail);
bookingRouter.post('/:id/cancel-request', validate({ body: cancelBookingSchema }), cancelBookingRequest);
bookingRouter.post('/:id/reschedule-request', validate({ body: rescheduleRequestSchema }), rescheduleBookingRequest);

// Admin
bookingRouter.get('/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.BOOKINGS_READ), validate({ query: listBookingsQuerySchema }), adminListBookings);
bookingRouter.get('/admin/:id', protect, requireAdmin, requirePermission(PERMISSIONS.BOOKINGS_READ), adminGetBooking);
bookingRouter.patch(
  '/admin/:id/status',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.BOOKINGS_WRITE),
  validate({ body: updateBookingStatusSchema }),
  adminUpdateBookingStatus,
);
bookingRouter.patch(
  '/admin/:id/notes',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.BOOKINGS_WRITE),
  validate({ body: updateBookingNotesSchema }),
  adminUpdateBookingNotes,
);
bookingRouter.post(
  '/admin/:id/reschedule/approve',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.BOOKINGS_WRITE),
  validate({ body: approveRescheduleSchema }),
  adminApproveReschedule,
);
bookingRouter.post(
  '/admin/:id/reschedule/reject',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.BOOKINGS_WRITE),
  validate({ body: z.object({ note: z.string().max(1000).optional() }) }),
  adminRejectReschedule,
);
