import { parentPort, workerData } from 'node:worker_threads';

const durationMs = workerData as number;
const deadline = Date.now() + durationMs;
while (Date.now() < deadline) {
  // Deliberately CPU-bound work, isolated from the HTTP event loop.
}
parentPort?.postMessage({ durationMs });
