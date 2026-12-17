import { jest } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { ConsoleMailerService } from './console-mailer.service';

describe('ConsoleMailerService', () => {
  it('writes the HTML under ./tmp/mail and masks the recipient in its log', async () => {
    const mailer = new ConsoleMailerService();
    const idempotencyKey = `test-${randomUUID()}`;
    const outputPath = join(process.cwd(), 'tmp', 'mail', `${idempotencyKey}.html`);
    const log = jest.spyOn(console, 'info').mockImplementation(() => {});

    try {
      await mailer.send({
        to: 'selam.customer@addiseats.test',
        subject: 'Order confirmed',
        html: '<html><body>Confirmed</body></html>',
        text: 'Confirmed',
        idempotencyKey,
      });

      expect(await readFile(outputPath, 'utf8')).toBe('<html><body>Confirmed</body></html>');
      const logLine = log.mock.calls.flat().join(' ');
      expect(logLine).toContain('s***@addiseats.test');
      expect(logLine).not.toContain('selam.customer@addiseats.test');
    } finally {
      log.mockRestore();
      await unlink(outputPath).catch(() => undefined);
    }
  });
});
