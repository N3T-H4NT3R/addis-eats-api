import { FileValidator } from '@nestjs/common';
import type { Express } from 'express';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class ImageFileValidator extends FileValidator<Record<string, never>> {
  constructor() {
    super({});
  }

  isValid(file?: Express.Multer.File): boolean {
    if (!file || !ALLOWED_MIME_TYPES.has(file.mimetype)) return false;
    const { buffer } = file;
    if (!buffer || buffer.length < 12) return false;

    const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const png = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    return (file.mimetype === 'image/jpeg' && jpeg)
      || (file.mimetype === 'image/png' && png)
      || (file.mimetype === 'image/webp' && webp);
  }

  buildErrorMessage(): string {
    return 'Only genuine JPEG, PNG, or WebP image files are accepted';
  }
}
