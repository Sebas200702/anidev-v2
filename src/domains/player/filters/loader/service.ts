/**
 * Lazy backend loader: GPU code is only fetched once the user opts in.
 *
 * @module domains/player/filters/loader/service
 */
import type { BackendKind, FilterBackend } from '@player/filters/types'

/** One lazy loader per backend; injectable for tests. */
export type BackendLoaders = Record<
  BackendKind,
  () => Promise<FilterBackend | null>
>

const DEFAULT_LOADERS: BackendLoaders = {
  webgpu: async () =>
    (await import('@player/filters/webgpu')).createWebGpuBackend(),
  webgl2: async () =>
    (await import('@player/filters/webgl')).createWebGl2Backend(),
}

/**
 * Starts the preferred backend; WebGPU falls back to WebGL2 when it fails.
 *
 * @returns The backend, or `null` when none can start.
 */
export async function createBackend(
  preferred: BackendKind,
  loaders: BackendLoaders = DEFAULT_LOADERS
): Promise<FilterBackend | null> {
  const order: BackendKind[] =
    preferred === 'webgpu' ? ['webgpu', 'webgl2'] : ['webgl2']
  for (const kind of order) {
    try {
      const backend = await loaders[kind]()
      if (backend) return backend
    } catch {
      // Try the next backend.
    }
  }
  return null
}
