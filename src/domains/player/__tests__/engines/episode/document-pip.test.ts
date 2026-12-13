/**
 * Unit tests for Document Picture-in-Picture (E8): support detection, window
 * size and the open / close / restore sequence.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it, vi } from 'vitest'
import {
  createDocumentPip,
  getPipWindowSize,
  hasDocumentPip,
  type PipWindowLike,
} from '@player/engines/episode/pip'

const fakeWindow = () => {
  const handlers = new Map<string, () => void>()
  const win = {
    addEventListener: (type: string, handler: () => void) =>
      handlers.set(type, handler),
    close: vi.fn(() => handlers.get('pagehide')?.()),
  } as unknown as PipWindowLike
  return { win, handlers }
}

const setup = (isPlaying = true) => {
  const { win, handlers } = fakeWindow()
  const calls: string[] = []
  const video = {
    paused: !isPlaying,
    videoWidth: 1920,
    videoHeight: 1080,
    play: vi.fn(async () => calls.push('play')),
  }
  const requestWindow = vi.fn(async () => win)
  const pip = createDocumentPip({
    api: { requestWindow },
    video: video as never,
    mount: (target) => {
      calls.push('mount')
      expect(target).toBe(win)
      return {
        dispose: () => calls.push('dispose'),
      }
    },
    moveVideo: (target) => calls.push(target === win ? 'move' : 'back'),
    restoreVideo: () => calls.push('restore'),
  })
  return { pip, win, handlers, calls, requestWindow, video }
}

describe('hasDocumentPip', () => {
  it('needs the API on the window', () => {
    expect(hasDocumentPip({ documentPictureInPicture: {} } as never)).toBe(true)
    expect(hasDocumentPip({} as never)).toBe(false)
    expect(hasDocumentPip(undefined)).toBe(false)
  })
})

describe('getPipWindowSize', () => {
  it('keeps the video aspect inside the bounds', () => {
    expect(getPipWindowSize(1920, 1080)).toEqual({ width: 480, height: 270 })
    const tall = getPipWindowSize(1080, 1920)
    expect(tall.height).toBeLessThanOrEqual(360)
    expect(tall.width).toBeGreaterThanOrEqual(320)
  })

  it('falls back to 16:9 for an unknown size', () => {
    expect(getPipWindowSize(0, 0)).toEqual({ width: 480, height: 270 })
  })
})

describe('createDocumentPip', () => {
  it('opens a window, mounts the controls, moves the video and keeps playing', async () => {
    const { pip, calls, requestWindow } = setup()
    await pip.open()
    expect(requestWindow).toHaveBeenCalledWith({ width: 480, height: 270 })
    expect(calls).toEqual(['mount', 'move', 'play'])
    expect(pip.isOpen()).toBe(true)
  })

  it('does not start a paused video', async () => {
    const { pip, calls } = setup(false)
    await pip.open()
    expect(calls).not.toContain('play')
  })

  it('puts the video back and disposes when the window closes', async () => {
    const { pip, calls, handlers } = setup()
    await pip.open()
    calls.length = 0
    handlers.get('pagehide')?.()
    expect(calls).toEqual(['restore', 'dispose', 'play'])
    expect(pip.isOpen()).toBe(false)
  })

  it('closes the window when toggled while open', async () => {
    const { pip, win } = setup()
    await pip.open()
    await pip.toggle()
    expect((win as never as { close: () => void }).close).toHaveBeenCalled()
    expect(pip.isOpen()).toBe(false)
  })

  it('stays closed when the browser refuses the window', async () => {
    const { pip, requestWindow } = setup()
    requestWindow.mockRejectedValueOnce(new Error('no gesture'))
    await expect(pip.open()).resolves.toBe(false)
    expect(pip.isOpen()).toBe(false)
  })
})
