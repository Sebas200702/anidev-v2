// @vitest-environment happy-dom
/**
 * Browser YouTube environment: hidden frame creation and message listening.
 *
 * @module domains/player/__tests__/engines/youtube-browser-environment
 */
import { createBrowserEnvironment } from '@player/engines/youtube/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createBrowserEnvironment', () => {
  it('reports the page origin', () => {
    expect(createBrowserEnvironment().origin).toBe(window.location.origin)
  })

  it('appends a hidden, non-focusable frame to the surface', () => {
    const surface = document.createElement('div')

    createBrowserEnvironment().createFrame('about:blank', surface)

    const frame = surface.querySelector('iframe')
    expect(frame?.getAttribute('src')).toBe('about:blank')
    expect(frame?.getAttribute('aria-hidden')).toBe('true')
    expect(frame?.tabIndex).toBe(-1)
    expect(frame?.allow).toContain('autoplay')
    expect(frame?.referrerPolicy).toBe('strict-origin-when-cross-origin')
  })

  it('removes the frame through its handle', () => {
    const surface = document.createElement('div')
    const handle = createBrowserEnvironment().createFrame(
      'about:blank',
      surface
    )
    handle.remove()
    expect(surface.querySelector('iframe')).toBeNull()
  })

  it('exposes the frame window and runs onLoad once', () => {
    const surface = document.createElement('div')
    const handle = createBrowserEnvironment().createFrame(
      'about:blank',
      surface
    )
    const frame = surface.querySelector('iframe') as HTMLIFrameElement
    expect(handle.contentWindow).toBe(frame.contentWindow)

    const onLoad = vi.fn()
    handle.onLoad(onLoad)
    frame.dispatchEvent(new Event('load'))
    frame.dispatchEvent(new Event('load'))
    expect(onLoad).toHaveBeenCalledTimes(1)
  })

  it('listens to window messages until the unsubscribe is called', () => {
    const handler = vi.fn()
    const stop = createBrowserEnvironment().listen(handler)
    window.dispatchEvent(new MessageEvent('message', { data: 'a' }))
    stop()
    window.dispatchEvent(new MessageEvent('message', { data: 'b' }))
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.calls[0][0].data).toBe('a')
  })
})
