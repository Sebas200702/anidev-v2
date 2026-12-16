// @vitest-environment happy-dom
/**
 * Entering fullscreen must not leak a rejection when the browser refuses.
 *
 * @module domains/player/__tests__/components/manga-immersive-toggle
 */
import { toggleImmersive } from '@player/components/MangaReader/immersive'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/MangaReader/use-manga-session', () => ({
  getMangaControls: () => ({}),
}))

describe('toggleImmersive', () => {
  it('handles a refused fullscreen request', () => {
    const layer = document.createElement('div')
    layer.setAttribute('data-media-layer', '')
    const handle = vi.fn()
    const request = vi.fn(() => ({ catch: handle }))
    layer.requestFullscreen = request as never
    document.body.append(layer)
    toggleImmersive()
    expect(request).toHaveBeenCalled()
    expect(handle).toHaveBeenCalled()
  })
})
