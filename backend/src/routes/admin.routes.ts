import { Router } from 'express';
import { z } from 'zod';
import { PERMISSIONS } from '@pandit/shared';
import {
  createAdminUser,
  dashboardReport,
  getAdminSettings,
  getIntegrationStatus,
  getPublicSettings,
  listAdminUsers,
  listAuditLogs,
  listPermissions,
  listRoles,
  resetAdminUserPassword,
  revenueReport,
  updateAdminUser,
  updateSettings,
} from '../controllers/admin.controller';
import { getCustomer, listCustomers, updateCustomer } from '../controllers/customer.controller';
import { protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  auditLogQuerySchema,
  createAdminUserSchema,
  resetAdminPasswordSchema,
  updateAdminUserSchema,
  updateSettingsSchema,
} from '../validators/admin.validators';
import { objectIdSchema } from '../validators/common.validators';

export const adminUserRouter = Router();
adminUserRouter.use(protect, requireAdmin);
adminUserRouter.get('/', requirePermission(PERMISSIONS.ADMINS_MANAGE), listAdminUsers);
adminUserRouter.post('/', requirePermission(PERMISSIONS.ADMINS_MANAGE), validate({ body: createAdminUserSchema }), createAdminUser);
adminUserRouter.patch('/:id', requirePermission(PERMISSIONS.ADMINS_MANAGE), validate({ body: updateAdminUserSchema }), updateAdminUser);
adminUserRouter.post(
  '/:id/reset-password',
  requirePermission(PERMISSIONS.ADMINS_MANAGE),
  validate({ body: resetAdminPasswordSchema }),
  resetAdminUserPassword,
);

export const roleRouter = Router();
roleRouter.use(protect, requireAdmin, requirePermission(PERMISSIONS.ADMINS_MANAGE));
roleRouter.get('/', listRoles);

export const permissionRouter = Router();
permissionRouter.use(protect, requireAdmin, requirePermission(PERMISSIONS.ADMINS_MANAGE));
permissionRouter.get('/', listPermissions);

export const auditLogRouter = Router();
auditLogRouter.use(protect, requireAdmin, requirePermission(PERMISSIONS.AUDIT_READ));
auditLogRouter.get('/', validate({ query: auditLogQuerySchema }), listAuditLogs);

export const settingsRouter = Router();
settingsRouter.get('/public', getPublicSettings);
settingsRouter.use(protect, requireAdmin);
settingsRouter.get('/integrations', requirePermission(PERMISSIONS.SETTINGS_READ), getIntegrationStatus);
settingsRouter.get('/', requirePermission(PERMISSIONS.SETTINGS_READ), getAdminSettings);
settingsRouter.put('/', requirePermission(PERMISSIONS.SETTINGS_WRITE), validate({ body: updateSettingsSchema }), updateSettings);

export const reportRouter = Router();
reportRouter.use(protect, requireAdmin, requirePermission(PERMISSIONS.REPORTS_READ));
reportRouter.get('/dashboard', dashboardReport);
reportRouter.get('/revenue', revenueReport);

export const customerRouter = Router();
customerRouter.use(protect, requireAdmin);
customerRouter.get('/', requirePermission(PERMISSIONS.CUSTOMERS_READ), listCustomers);
customerRouter.get('/:id', requirePermission(PERMISSIONS.CUSTOMERS_READ), validate({ params: z.object({ id: objectIdSchema }) }), getCustomer);
customerRouter.patch(
  '/:id',
  requirePermission(PERMISSIONS.CUSTOMERS_WRITE),
  validate({
    params: z.object({ id: objectIdSchema }),
    body: z.object({
      notes: z.string().max(2000).optional(),
      city: z.string().max(120).optional(),
      state: z.string().max(120).optional(),
      gotra: z.string().max(120).optional(),
    }),
  }),
  updateCustomer,
);
