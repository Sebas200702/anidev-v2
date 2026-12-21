/**
 * Spawns the hash worker (kept next to the worker so Vite bundles it).
 *
 * @module lib/scene-capture/create-hash-worker
 */

/** A module Web Worker running `hash-worker.ts`. */
export const createHashWorker = (): Worker =>
  new Worker(new URL('./hash-worker.ts', import.meta.url), { type: 'module' })
