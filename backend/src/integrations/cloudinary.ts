import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

let configured = false;

function ensureConfigured(): void {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'MEDIA_STORAGE_NOT_CONFIGURED',
      'Media storage is not configured. Set Cloudinary credentials or contact the administrator.',
    );
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
}

export interface UploadedMedia {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  resourceType: string;
}

export async function uploadMedia(
  buffer: Buffer,
  mimetype: string,
  folder = 'pandit-platform',
): Promise<UploadedMedia> {
  ensureConfigured();
  const resourceType = mimetype.startsWith('video/') ? 'video' : 'image';

  return new Promise<UploadedMedia>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error || !result) {
          reject(new ApiError(502, 'MEDIA_UPLOAD_FAILED', 'Media upload failed'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          resourceType,
        });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteMedia(publicId: string, resourceType = 'image'): Promise<void> {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}
