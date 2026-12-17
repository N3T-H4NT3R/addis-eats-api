import { Injectable } from '@nestjs/common';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import type { StorageService } from './storage.service';
import { appConfig } from '../config/app.config';

@Injectable()
export class LocalStorageService implements StorageService {
  private readonly root = appConfig.uploadStorageDirectory;

  async put(key: string, contents: Buffer): Promise<void> {
    const target = this.resolveKey(key);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents, { flag: 'wx' });
  }

  async delete(key: string): Promise<void> {
    const target = this.resolveKey(key);
    try {
      await unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private resolveKey(key: string): string {
    const target = resolve(this.root, key);
    const fromRoot = relative(this.root, target);
    if (!key || isAbsolute(key) || fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
      throw new Error('Storage key escapes the configured storage directory');
    }
    return target;
  }
}
