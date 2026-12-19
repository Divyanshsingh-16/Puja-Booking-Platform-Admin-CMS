import { Router } from 'express';
import { authRouter } from './auth.routes';
import { pujaCategoryRouter, pujaRouter } from './puja.routes';
import { calendarRouter, muhuratRouter, timeSlotRouter } from './muhurat.routes';
import { bookingRouter } from './booking.routes';
import { paymentRouter } from './payment.routes';
import {
  blogCategoryRouter,
  blogRouter,
  couponRouter,
  enquiryRouter,
  faqRouter,
  galleryRouter,
  menuRouter,
  notificationRouter,
  pageRouter,
  testimonialRouter,
} from './content.routes';
import {
  adminUserRouter,
  auditLogRouter,
  customerRouter,
  permissionRouter,
  reportRouter,
  roleRouter,
  settingsRouter,
} from './admin.routes';
import { uploadRouter } from './upload.routes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/pujas', pujaRouter);
apiRouter.use('/puja-categories', pujaCategoryRouter);
apiRouter.use('/calendar', calendarRouter);
apiRouter.use('/muhurat', muhuratRouter);
apiRouter.use('/time-slots', timeSlotRouter);
apiRouter.use('/bookings', bookingRouter);
apiRouter.use('/payments', paymentRouter);
apiRouter.use('/blogs', blogRouter);
apiRouter.use('/blog-categories', blogCategoryRouter);
apiRouter.use('/gallery', galleryRouter);
apiRouter.use('/faqs', faqRouter);
apiRouter.use('/pages', pageRouter);
apiRouter.use('/menus', menuRouter);
apiRouter.use('/testimonials', testimonialRouter);
apiRouter.use('/coupons', couponRouter);
apiRouter.use('/enquiries', enquiryRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/admin-users', adminUserRouter);
apiRouter.use('/roles', roleRouter);
apiRouter.use('/permissions', permissionRouter);
apiRouter.use('/audit-logs', auditLogRouter);
apiRouter.use('/settings', settingsRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/customers', customerRouter);
apiRouter.use('/uploads', uploadRouter);
