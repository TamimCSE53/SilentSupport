import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    const token = crypto.randomBytes(12).toString('hex');
    cb(null, `${Date.now()}-${token}${ext}`);
  },
});

export const mediaUpload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max for video/photo posts
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.has(file.mimetype) || ALLOWED_VIDEO_TYPES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Only image (JPG, PNG, WEBP, GIF) and video (MP4, WEBM, MOV, OGG) files are allowed.'));
  },
});

export function inferMediaType(mimetype = '') {
  if (ALLOWED_IMAGE_TYPES.has(mimetype)) return 'image';
  if (ALLOWED_VIDEO_TYPES.has(mimetype)) return 'video';
  return 'none';
}
