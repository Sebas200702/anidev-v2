// @vitest-environment happy-dom
/**
 * The trailer iframe is oversized so the embed's own title bar and logo fall
 * outside the clipped media layer.
 *
 * @module domains/player/__tests__/engines/youtube-frame-dom
 */
import { createBrowserEnvironment } from '@player/engines/youtube/dom'
import { describe, expect, it } from 'vitest'

describe('createBrowserEnvironment frame', () => {
  it('extends past the surface above and below and takes no pointer events', () => {
    const surface = document.createElement('div')
    createBrowserEnvironment().createFrame('about:blank', surface)
    const frame = surface.querySelector('iframe') as HTMLIFrameElement
    expect(frame.className).toContain('pointer-events-none')
    expect(frame.className).toContain('-top-20')
    expect(frame.className).toContain('h-[calc(100%+10rem)]')
  })
})
