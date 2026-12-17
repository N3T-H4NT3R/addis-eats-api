import {
  Inject,
  Injectable,
  Optional,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import sharp from 'sharp';
import { STORAGE_SERVICE } from './storage.constants';
import type { StorageService } from './storage.service';

export const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

export interface ImageKeys {
  imageKey: string;
  thumbnailKey: string;
}

@Injectable()
export class ImageUploadService {
  constructor(
    @Optional() @Inject(STORAGE_SERVICE) private readonly storage?: StorageService,
  ) {}

  async replace(
    file: Express.Multer.File,
    previousKeys: Array<string | undefined>,
    persist: (keys: ImageKeys) => void,
  ): Promise<ImageKeys> {
    if (!this.storage) throw new Error('Image storage has not been configured');
    if (file.size > MAX_IMAGE_SIZE || file.buffer.length > MAX_IMAGE_SIZE) {
      throw new PayloadTooLargeException('Image must not exceed 2 MB');
    }

    const inputType = this.detectType(file.buffer);
    if (!inputType || !this.mimeMatches(file.mimetype, inputType.mime)) {
      throw new UnprocessableEntityException('Image content does not match an allowed image type');
    }

    let image: Buffer;
    let thumbnail: Buffer;
    try {
      [image, thumbnail] = await Promise.all([
        sharp(file.buffer, { failOn: 'error' })
          .rotate()
          .resize(1200, 800, { fit: 'cover' })
          .webp({ quality: 82 })
          .toBuffer(),
        sharp(file.buffer, { failOn: 'error' })
          .rotate()
          .resize(320, 240, { fit: 'cover' })
          .webp({ quality: 72 })
          .toBuffer(),
      ]);
    } catch {
      throw new UnprocessableEntityException('Image data could not be decoded');
    }

    const id = randomUUID();
    const keys: ImageKeys = {
      imageKey: `${id}.webp`,
      thumbnailKey: `${id}-thumb.webp`,
    };
    const createdKeys: string[] = [];
    try {
      await this.storage.put(keys.imageKey, image);
      createdKeys.push(keys.imageKey);
      await this.storage.put(keys.thumbnailKey, thumbnail);
      createdKeys.push(keys.thumbnailKey);
      persist(keys);
    } catch (error) {
      await Promise.allSettled(createdKeys.map((key) => this.storage!.delete(key)));
      throw error;
    }

    await Promise.all(previousKeys.filter((key): key is string => Boolean(key)).map((key) => this.storage!.delete(key)));
    return keys;
  }

  private detectType(buffer: Buffer): { mime: string } | undefined {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { mime: 'image/jpeg' };
    }
    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return { mime: 'image/png' };
    }
    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
      return { mime: 'image/webp' };
    }
    return undefined;
  }

  private mimeMatches(received: string, detected: string): boolean {
    return received === detected;
  }
}
