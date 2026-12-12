import { describe, expect, it, vi } from 'vitest'
import { createBackend } from '@player/filters/loader'
import type { FilterBackend } from '@player/filters/types'

const fake = (kind: FilterBackend['kind']) =>
  ({ kind }) as unknown as FilterBackend

describe('createBackend', () => {
  it('uses the preferred backend when it starts', async () => {
    const loaders = {
      webgpu: vi.fn(async () => fake('webgpu')),
      webgl2: vi.fn(async () => fake('webgl2')),
    }
    expect((await createBackend('webgpu', loaders))?.kind).toBe('webgpu')
    expect(loaders.webgl2).not.toHaveBeenCalled()
  })

  it('falls back to the older backend when the newer one fails to start', async () => {
    const loaders = {
      webgpu: vi.fn(async () => null),
      webgl2: vi.fn(async () => fake('webgl2')),
    }
    expect((await createBackend('webgpu', loaders))?.kind).toBe('webgl2')
  })

  it('also falls back when the newer one throws', async () => {
    const loaders = {
      webgpu: vi.fn(async () => {
        throw new Error('device lost')
      }),
      webgl2: vi.fn(async () => fake('webgl2')),
    }
    expect((await createBackend('webgpu', loaders))?.kind).toBe('webgl2')
  })

  it('returns null when nothing starts', async () => {
    const loaders = {
      webgpu: vi.fn(async () => null),
      webgl2: vi.fn(async () => null),
    }
    expect(await createBackend('webgl2', loaders)).toBeNull()
  })
})
