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

/**
 * Verifies the file signature matches the declared MIME type. Multer trusts the
 * client-provided content type, so this check is what actually prevents
 * disguised executables from being stored.
 */
export function matchesMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (buffer.length < 12) return false;
  switch (mimetype) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp':
      return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    case 'image/avif':
      return buffer.subarray(4, 12).toString('ascii').includes('ftypavi');
    case 'video/mp4':
      return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
    default:
      return false;
  }
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

export const uploadFile = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw ApiError.badRequest('No file uploaded');
  if (!isAllowedMimeType(file.mimetype)) throw ApiError.badRequest('Unsupported file type');
  if (file.size > MAX_UPLOAD_BYTES) throw ApiError.badRequest('File is too large (max 8 MB)');
  if (!matchesMagicBytes(file.buffer, file.mimetype)) {
    throw ApiError.badRequest('File content does not match its declared type');
  }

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

  const extension = EXTENSION_BY_MIME[file.mimetype] ?? '';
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
