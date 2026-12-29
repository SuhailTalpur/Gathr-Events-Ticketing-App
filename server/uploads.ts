import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';

export const UPLOADS_DIR = path.resolve('uploads');

const ALLOWED_MIME_TO_EXT: Record<string, { ext: string; type: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', type: 'image' },
  'image/png': { ext: '.png', type: 'image' },
  'image/webp': { ext: '.webp', type: 'image' },
  'image/gif': { ext: '.gif', type: 'image' },
  'video/mp4': { ext: '.mp4', type: 'video' },
  'video/webm': { ext: '.webm', type: 'video' },
  'video/quicktime': { ext: '.mov', type: 'video' },
};

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env['CLOUDINARY_CLOUD_NAME']?.trim() &&
      process.env['CLOUDINARY_API_KEY']?.trim() &&
      process.env['CLOUDINARY_API_SECRET']?.trim(),
  );
}

function ensureCloudinaryConfigured(): void {
  cloudinary.config({
    cloud_name: process.env['CLOUDINARY_CLOUD_NAME']?.trim(),
    api_key: process.env['CLOUDINARY_API_KEY']?.trim(),
    api_secret: process.env['CLOUDINARY_API_SECRET']?.trim(),
    secure: true,
  });
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 40 * 1024 * 1024, // 40 MB max per image/video
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(new Error('Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4, WebM, or MOV files.'));
      return;
    }
    cb(null, true);
  },
});

export interface UploadResult {
  url: string;
  type: 'image' | 'video';
  storage: 'cloudinary' | 'local';
  publicId?: string;
}

export async function storeUploadedFile(file: Express.Multer.File): Promise<UploadResult> {
  const meta = ALLOWED_MIME_TO_EXT[file.mimetype];
  if (!meta) {
    throw new Error('Unsupported media MIME type');
  }

  if (isCloudinaryConfigured()) {
    ensureCloudinaryConfigured();
    const uploaded = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'gathr-events',
            resource_type: meta.type,
          },
          (error, result) => {
            if (error || !result) return reject(error || new Error('Cloudinary upload failed'));
            resolve({ secure_url: result.secure_url, public_id: result.public_id });
          },
        );
        stream.end(file.buffer);
      },
    );
    return {
      url: uploaded.secure_url,
      type: meta.type,
      storage: 'cloudinary',
      publicId: uploaded.public_id,
    };
  }

  // Safe confined local disk upload fallback for preview
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const filename = `${crypto.randomBytes(16).toString('hex')}${meta.ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path');
  }
  fs.writeFileSync(targetPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    type: meta.type,
    storage: 'local',
  };
}
