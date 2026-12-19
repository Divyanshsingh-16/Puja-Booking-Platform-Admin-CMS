import { Router } from 'express';
import { PERMISSIONS } from '@pandit/shared';
import {
  adminGetMuhurat,
  adminListMuhurats,
  bulkImportMuhurats,
  createMuhurat,
  createTimeSlot,
  deleteMuhurat,
  deleteTimeSlot,
  getPublicCalendar,
  getPublicMuhurat,
  listTimeSlots,
  updateMuhurat,
  updateTimeSlot,
} from '../controllers/muhurat.controller';
import { protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  bulkImportMuhuratSchema,
  calendarQuerySchema,
  createMuhuratSchema,
  createTimeSlotSchema,
  updateMuhuratSchema,
  updateTimeSlotSchema,
} from '../validators/muhurat.validators';

export const calendarRouter = Router();
calendarRouter.get('/', validate({ query: calendarQuerySchema }), getPublicCalendar);

export const muhuratRouter = Router();

muhuratRouter.get('/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.CALENDAR_READ), adminListMuhurats);
muhuratRouter.get('/admin/:id', protect, requireAdmin, requirePermission(PERMISSIONS.CALENDAR_READ), adminGetMuhurat);
muhuratRouter.post(
  '/bulk-import',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CALENDAR_WRITE),
  validate({ body: bulkImportMuhuratSchema }),
  bulkImportMuhurats,
);
muhuratRouter.post(
  '/',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CALENDAR_WRITE),
  validate({ body: createMuhuratSchema }),
  createMuhurat,
);
muhuratRouter.patch(
  '/:id',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CALENDAR_WRITE),
  validate({ body: updateMuhuratSchema }),
  updateMuhurat,
);
muhuratRouter.delete('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.CALENDAR_WRITE), deleteMuhurat);
muhuratRouter.get('/:id', getPublicMuhurat);

export const timeSlotRouter = Router();

timeSlotRouter.get('/', protect, requireAdmin, requirePermission(PERMISSIONS.CALENDAR_READ), listTimeSlots);
timeSlotRouter.post(
  '/',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CALENDAR_WRITE),
  validate({ body: createTimeSlotSchema }),
  createTimeSlot,
);
timeSlotRouter.patch(
  '/:id',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CALENDAR_WRITE),
  validate({ body: updateTimeSlotSchema }),
  updateTimeSlot,
);
timeSlotRouter.delete('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.CALENDAR_WRITE), deleteTimeSlot);
