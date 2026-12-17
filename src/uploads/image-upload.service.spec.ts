import { PayloadTooLargeException, UnprocessableEntityException } from '@nestjs/common';
import { jest } from '@jest/globals';
import type { Express } from 'express';
import sharp from 'sharp';
import { ImageUploadService } from './image-upload.service';
import { LocalStorageService } from './local-storage.service';
import type { StorageService } from './storage.service';

describe('ImageUploadService', () => {
  let stored: Map<string, Buffer>;
  let storage: StorageService;
  let service: ImageUploadService;

  beforeEach(() => {
    stored = new Map();
    const deleteMock = jest.fn(async (key: string) => {
      stored.delete(key);
    });
    storage = {
      put: jest.fn(async (key: string, value: Buffer) => {
        stored.set(key, value);
      }),
      delete: deleteMock,
    };
    service = new ImageUploadService(storage);
  });

  async function fileWith(buffer: Buffer, overrides: Partial<Express.Multer.File> = {}): Promise<Express.Multer.File> {
    return {
      fieldname: 'file',
      originalname: 'untrusted-input.jpg',
      encoding: '7bit',
      mimetype: 'image/png',
      size: buffer.length,
      destination: '',
      filename: '',
      path: '',
      buffer,
      ...overrides,
    };
  }

  it('stores UUID WebP variants at exact sizes without retaining EXIF or source names', async () => {
    const source = await sharp({
      create: { width: 1400, height: 900, channels: 3, background: '#2f8f64' },
    }).png().toBuffer();
    const keys = await service.replace(await fileWith(source), [], () => undefined);

    expect(keys.imageKey).toMatch(/^[0-9a-f-]{36}\.webp$/);
    expect(keys.thumbnailKey).toMatch(/^[0-9a-f-]{36}-thumb\.webp$/);
    expect(keys.imageKey).not.toContain('untrusted-input');
    expect(stored.size).toBe(2);
    const main = stored.get(keys.imageKey)!;
    const thumb = stored.get(keys.thumbnailKey)!;
    await expect(sharp(main).metadata()).resolves.toMatchObject({ width: 1200, height: 800, format: 'webp' });
    await expect(sharp(thumb).metadata()).resolves.toMatchObject({ width: 320, height: 240, format: 'webp' });
    expect(main.length).toBeGreaterThan(thumb.length);
    expect((await sharp(main).metadata()).exif).toBeUndefined();
  });

  it('deletes old variants after a successful record write', async () => {
    stored.set('old.webp', Buffer.from('old'));
    stored.set('old-thumb.webp', Buffer.from('old thumb'));
    const source = await sharp({
      create: { width: 16, height: 16, channels: 3, background: '#aa3355' },
    }).png().toBuffer();
    const persist = jest.fn();

    await service.replace(await fileWith(source), ['old.webp', 'old-thumb.webp'], persist);

    expect(persist).toHaveBeenCalledTimes(1);
    expect(stored.has('old.webp')).toBe(false);
    expect(stored.has('old-thumb.webp')).toBe(false);
    expect(stored.size).toBe(2);
  });

  it('deletes newly stored variants when persistence fails', async () => {
    const source = await sharp({
      create: { width: 16, height: 16, channels: 3, background: '#3355aa' },
    }).png().toBuffer();

    await expect(
      service.replace(await fileWith(source), [], () => {
        throw new Error('database unavailable');
      }),
    ).rejects.toThrow('database unavailable');
    expect(stored.size).toBe(0);
  });

  it('rejects spoofed PHP content and files larger than 2 MB', async () => {
    const php = Buffer.from('<?php echo "not an image"; ?>');
    await expect(service.replace(await fileWith(php), [], () => undefined))
      .rejects.toBeInstanceOf(UnprocessableEntityException);

    const tooLarge = Buffer.alloc(2 * 1024 * 1024 + 1);
    await expect(service.replace(await fileWith(tooLarge), [], () => undefined))
      .rejects.toBeInstanceOf(PayloadTooLargeException);
  });

  it('asserts that local storage keys cannot escape the storage root', async () => {
    const localStorage = new LocalStorageService();
    await expect(localStorage.put('../escape.webp', Buffer.from('nope')))
      .rejects.toThrow('escapes the configured storage directory');
  });
});
