import { Controller, Get, NotFoundException, Query } from '@nestjs/common';
import { Worker } from 'node:worker_threads';
import { join } from 'node:path';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../public.decorator';
import { appConfig } from '../../config/app.config';

// A dev-only route that forces an unexpected error, so the global filter can
// be proven to turn it into a shaped 500 rather than a raw stack trace. It is
// the only caller in run-all.sh's acceptance check; in production it answers
// 404 so a stray request can never ship the bug.
//
// This mirrors the deck's "break a service method on purpose" check, made
// reproducible: a real TypeError at runtime, typed through `unknown` so the
// compiler permits the cast.
@ApiTags('Dev')
@Public()
@Controller('_dev')
export class DevController {
  @Get('block')
  @ApiOperation({ summary: 'Block the event loop to demonstrate lag' })
  block(@Query('ms') requestedMs?: string): { durationMs: number; execution: string } {
    this.requireDevelopment();
    const durationMs = this.duration(requestedMs);
    const deadline = Date.now() + durationMs;
    while (Date.now() < deadline) {
      // Deliberately block the event loop for this comparison route.
    }
    return { durationMs, execution: 'event-loop' };
  }

  @Get('block-worker')
  @ApiOperation({ summary: 'Run the same CPU-bound work in a worker thread' })
  async blockWorker(@Query('ms') requestedMs?: string): Promise<{ durationMs: number; execution: string }> {
    this.requireDevelopment();
    const durationMs = this.duration(requestedMs);
    const workerPath = join(__dirname, 'csv.worker.js');
    return new Promise((resolve, reject) => {
      const worker = new Worker(workerPath, { workerData: durationMs });
      worker.once('message', () => resolve({ durationMs, execution: 'worker-thread' }));
      worker.once('error', reject);
      worker.once('exit', (code) => {
        if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
      });
    });
  }

  @Get('boom')
  @ApiOperation({ summary: 'Force an error for development' })
  @ApiResponse({ status: 404, description: 'Not Found' })
  boom(): never {
    if (appConfig.isProduction) {
      throw new NotFoundException();
    }
    throw new TypeError('Forced development error');
  }

  private requireDevelopment(): void {
    if (appConfig.isProduction) throw new NotFoundException();
  }

  private duration(requestedMs?: string): number {
    const value = Number(requestedMs ?? 2_000);
    if (!Number.isInteger(value) || value < 100 || value > 10_000) {
      throw new NotFoundException('ms must be an integer from 100 to 10000');
    }
    return value;
  }
}
