import { Router } from 'express';
import { PERMISSIONS } from '@pandit/shared';
import {
  adminGetPuja,
  adminListCategories,
  adminListPujas,
  createCategory,
  createPuja,
  deleteCategory,
  deletePuja,
  getPujaBySlug,
  listCategories,
  listPujas,
  updateCategory,
  updatePuja,
} from '../controllers/puja.controller';
import { protect, requireAdmin, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createCategorySchema,
  createPujaSchema,
  listPujasQuerySchema,
  updateCategorySchema,
  updatePujaSchema,
} from '../validators/puja.validators';

export const pujaRouter = Router();

// Public
pujaRouter.get('/', validate({ query: listPujasQuerySchema }), listPujas);

// Admin (declared before /:slug)
pujaRouter.get('/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_READ), adminListPujas);
pujaRouter.get('/admin/:id', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_READ), adminGetPuja);
pujaRouter.post('/', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), validate({ body: createPujaSchema }), createPuja);
pujaRouter.patch('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), validate({ body: updatePujaSchema }), updatePuja);
pujaRouter.delete('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), deletePuja);

pujaRouter.get('/:slug', getPujaBySlug);

export const pujaCategoryRouter = Router();

pujaCategoryRouter.get('/', listCategories);
pujaCategoryRouter.get('/admin/all', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_READ), adminListCategories);
pujaCategoryRouter.post('/', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), validate({ body: createCategorySchema }), createCategory);
pujaCategoryRouter.patch('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), validate({ body: updateCategorySchema }), updateCategory);
pujaCategoryRouter.delete('/:id', protect, requireAdmin, requirePermission(PERMISSIONS.PUJAS_WRITE), deleteCategory);
