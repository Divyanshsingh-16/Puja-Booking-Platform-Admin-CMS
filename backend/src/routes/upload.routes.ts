import { Router } from 'express';
import multer from 'multer';
import { PERMISSIONS } from '@pandit/shared';
import { protect, requireAdmin, requirePermission } from '../middleware/auth';
import { MAX_UPLOAD_BYTES, isAllowedMimeType, uploadFile } from '../controllers/upload.controller';
import { ApiError } from '../utils/ApiError';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!isAllowedMimeType(file.mimetype)) {
      callback(ApiError.badRequest('Unsupported file type'));
      return;
    }
    callback(null, true);
  },
});

export const uploadRouter = Router();
uploadRouter.post(
  '/',
  protect,
  requireAdmin,
  requirePermission(PERMISSIONS.CONTENT_WRITE),
  upload.single('file'),
  uploadFile,
);
