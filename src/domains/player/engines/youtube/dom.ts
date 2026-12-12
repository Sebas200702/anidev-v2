/**
 * Browser implementation of the YouTube environment.
 *
 * @module domains/player/engines/youtube/dom
 */
import type { FrameHandle, YouTubeEnvironment } from './types'

const FRAME_ALLOW = 'autoplay; encrypted-media; picture-in-picture'
const FRAME_CLASS = 'pointer-events-none absolute inset-0 size-full border-0'

const toHandle = (frame: HTMLIFrameElement): FrameHandle => ({
  get contentWindow() {
    return frame.contentWindow
  },
  onLoad: (callback) =>
    frame.addEventListener('load', callback, { once: true }),
  remove: () => frame.remove(),
})

/** Creates the environment backed by `window` and a real `<iframe>`. */
export const createBrowserEnvironment = (): YouTubeEnvironment => ({
  origin: window.location.origin,
  createFrame: (src, surface) => {
    const frame = document.createElement('iframe')
    frame.className = FRAME_CLASS
    frame.allow = FRAME_ALLOW
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.tabIndex = -1
    frame.setAttribute('aria-hidden', 'true')
    frame.src = src
    surface.append(frame)
    return toHandle(frame)
  },
  listen: (handler) => {
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  },
})
