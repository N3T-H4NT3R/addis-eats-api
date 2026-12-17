import { Injectable } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MailMessage, MailerService } from './mailer.service';
import { appConfig } from '../../config/app.config';

@Injectable()
export class ConsoleMailerService implements MailerService {
  async send(message: MailMessage): Promise<void> {
    const outputDirectory = appConfig.mailOutputDirectory;
    const safeKey = message.idempotencyKey.replace(/[^a-zA-Z0-9._-]/g, '_');
    const outputPath = join(outputDirectory, `${safeKey}.html`);

    await mkdir(outputDirectory, { recursive: true });
    await writeFile(outputPath, message.html, 'utf8');
    console.info(
      `Confirmation HTML written for ${this.maskAddress(message.to)} to ${outputPath}`,
    );
  }

  private maskAddress(address: string): string {
    const separator = address.lastIndexOf('@');
    if (separator <= 0 || separator === address.length - 1) return '[masked]';
    return `${address[0]}***@${address.slice(separator + 1)}`;
  }
}
