import { defaultLoadHls } from '@player/engines/episode/driver'
import { describe, expect, it, vi } from 'vitest'

vi.mock('hls.js', () => ({ default: class FullHls {} }))
vi.mock('hls.js/light', () => ({ default: class LightHls {} }))

describe('default hls.js loader', () => {
  it('uses the full build so alternate audio renditions work', async () => {
    const Hls = await defaultLoadHls()
    expect((Hls as unknown as { name: string }).name).toBe('FullHls')
  })
})
