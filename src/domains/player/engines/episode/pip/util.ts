/**
 * Document Picture-in-Picture: support check, window size and the session.
 *
 * @module domains/player/engines/episode/pip/util
 * @remarks
 * Moving a `<video>` into another document pauses it, so playback is resumed
 * after every move when it was running. The video announces entering and
 * leaving the window with `PIP_ENTER_EVENT` / `PIP_LEAVE_EVENT`, so the
 * enhancement can step aside while the picture lives in another document. Closing the window (the viewer's
 * back button or the window's own close) always brings the video home.
 */
import {
  PIP_DEFAULT_WIDTH,
  PIP_ENTER_EVENT,
  PIP_LEAVE_EVENT,
  PIP_MAX_HEIGHT,
  PIP_MIN_WIDTH,
} from './constants'
import type { DocumentPip, DocumentPipDeps, PipWindowLike } from './types'

/** Whether the window offers Document Picture-in-Picture. */
export const hasDocumentPip = (
  win: { documentPictureInPicture?: unknown } | undefined
): boolean => Boolean(win && 'documentPictureInPicture' in win)

/** Window size that keeps the video's aspect ratio. */
export const getPipWindowSize = (
  videoWidth: number,
  videoHeight: number
): { width: number; height: number } => {
  const aspect =
    videoWidth > 0 && videoHeight > 0 ? videoWidth / videoHeight : 16 / 9
  let width = PIP_DEFAULT_WIDTH
  let height = Math.round(width / aspect)
  if (height > PIP_MAX_HEIGHT) {
    height = PIP_MAX_HEIGHT
    width = Math.max(PIP_MIN_WIDTH, Math.round(height * aspect))
  }
  return { width, height }
}

/** Creates the controller for one video element. */
export const createDocumentPip = (deps: DocumentPipDeps): DocumentPip => {
  const { api, video } = deps
  let current: PipWindowLike | undefined
  const resume = () => video.play().catch(() => undefined)

  const open = async (): Promise<boolean> => {
    if (current) return true
    const wasPlaying = !video.paused
    let win: PipWindowLike
    try {
      win = await api.requestWindow(
        getPipWindowSize(video.videoWidth, video.videoHeight)
      )
    } catch {
      return false
    }
    const ui = deps.mount(win)
    current = win
    win.addEventListener('pagehide', () => {
      const wasRunning = !video.paused
      current = undefined
      deps.restoreVideo()
      video.dispatchEvent(new Event(PIP_LEAVE_EVENT))
      ui.dispose()
      if (wasRunning) void resume()
    })
    deps.moveVideo(win)
    video.dispatchEvent(new Event(PIP_ENTER_EVENT))
    if (wasPlaying) await resume()
    return true
  }

  return {
    open,
    isOpen: () => current !== undefined,
    close: () => current?.close(),
    async toggle() {
      if (!current) return open()
      current.close()
      return false
    },
  }
}
