import { Router } from 'express';
import { PERMISSIONS } from '@pandit/shared';
import {
  adminApproveRefund,
  adminCreateRefund,
  adminListPayments,
  adminListRefunds,
  adminProcessRefund,
  adminRejectRefund,
  createOrderHandler,
  customerCreateRefund,
  getReceipt,
  verifyPaymentHandler,
} from '../controllers/payment.controller';
import { optionalAuth, protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createOrderSchema,
  createRefundSchema,
  customerRefundRequestSchema,
  rejectRefundSchema,
  verifyPaymentSchema,
} from '../validators/payment.validators';

export const paymentRouter = Router();

// Customer flows
paymentRouter.post('/create-order', optionalAuth, validate({ body: createOrderSchema }), createOrderHandler);
paymentRouter.post('/verify', validate({ body: verifyPaymentSchema }), verifyPaymentHandler);
paymentRouter.get('/:id/receipt', optionalAuth, getReceipt);
paymentRouter.post('/refunds/request', validate({ body: customerRefundRequestSchema }), customerCreateRefund);

// Admin
paymentRouter.get('/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.PAYMENTS_READ), adminListPayments);
paymentRouter.get('/refunds/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.PAYMENTS_READ), adminListRefunds);
paymentRouter.post(
  '/refunds/admin',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.PAYMENTS_WRITE),
  validate({ body: createRefundSchema }),
  adminCreateRefund,
);
paymentRouter.post(
  '/refunds/admin/:id/approve',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.PAYMENTS_WRITE),
  adminApproveRefund,
);
paymentRouter.post(
  '/refunds/admin/:id/reject',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.PAYMENTS_WRITE),
  validate({ body: rejectRefundSchema }),
  adminRejectRefund,
);
paymentRouter.post(
  '/refunds/admin/:id/process',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.PAYMENTS_WRITE),
  adminProcessRefund,
);
