import crypto from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import type { Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { isCloudinaryConfigured, uploadMedia } from '../integrations/cloudinary';
import { isProd } from '../config/env';

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'video/mp4',
  'video/webm',
] as const;

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export function isAllowedMimeType(mimetype: string): boolean {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mimetype);
}

export const uploadFile = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw ApiError.badRequest('No file uploaded');
  if (!isAllowedMimeType(file.mimetype)) throw ApiError.badRequest('Unsupported file type');
  if (file.size > MAX_UPLOAD_BYTES) throw ApiError.badRequest('File is too large (max 8 MB)');

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadMedia(file.buffer, file.mimetype);
    sendSuccess(
      res,
      { url: uploaded.url, publicId: uploaded.publicId, width: uploaded.width, height: uploaded.height, resourceType: uploaded.resourceType },
      { status: 201, message: 'File uploaded' },
    );
    return;
  }

  if (isProd) {
    throw new ApiError(503, 'MEDIA_STORAGE_NOT_CONFIGURED', 'Cloudinary must be configured in production');
  }

  const extension = path.extname(file.originalname).toLowerCase().slice(0, 10) || '';
  const filename = `${crypto.randomUUID()}${extension}`;
  const directory = path.resolve(process.cwd(), 'uploads');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), file.buffer);
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  sendSuccess(
    res,
    { url: `${baseUrl}/uploads/${filename}`, publicId: `local:${filename}`, resourceType: file.mimetype.startsWith('video/') ? 'video' : 'image' },
    { status: 201, message: 'File uploaded to local development storage' },
  );
});
