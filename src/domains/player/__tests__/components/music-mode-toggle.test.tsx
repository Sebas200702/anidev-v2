// @vitest-environment happy-dom
/**
 * The audio/video toggle outside the settings: state selector, hook and button.
 *
 * @module domains/player/__tests__/components/music-mode-toggle
 */
import { MusicModeButton } from '@player/components/music-mode-toggle/MusicModeButton'
import {
  getModeToggle,
  useMusicMode,
} from '@player/components/music-mode-toggle/use-music-mode'
import { getThumb } from '@player/components/MobileBar/thumb'
import { musicControls, patchMusicSession } from '@player/engines/audio/session'
import { act } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const base = { mode: 'audio', hasVideo: true, isSwitching: false } as const

describe('getModeToggle', () => {
  it('offers video from audio and audio from video', () => {
    expect(getModeToggle(base)).toMatchObject({ isVideo: false, next: 'video' })
    expect(getModeToggle({ ...base, mode: 'video' })).toMatchObject({
      isVideo: true,
      next: 'audio',
    })
  })

  it('shows the pending mode while a switch loads (last click wins)', () => {
    const state = getModeToggle({
      ...base,
      isSwitching: true,
      pendingMode: 'video',
    })
    expect(state).toMatchObject({ isVideo: true, isSwitching: true })
    expect(state.next).toBe('audio')
  })

  it('disables video when the song has none, but never the way back', () => {
    expect(getModeToggle({ ...base, hasVideo: false }).isDisabled).toBe(true)
    expect(
      getModeToggle({ ...base, mode: 'video', hasVideo: false }).isDisabled
    ).toBe(false)
  })
})

describe('MusicModeButton markup', () => {
  const button = (change: object = {}) =>
    renderToStaticMarkup(
      <MusicModeButton
        isVideo={false}
        hasVideo
        isSwitching={false}
        onToggle={vi.fn()}
        {...change}
      />
    )

  it('labels the action and reports the pressed state', () => {
    expect(button()).toContain('aria-label="Switch to video"')
    expect(button()).toContain('aria-pressed="false"')
    const video = button({ isVideo: true })
    expect(video).toContain('aria-label="Switch to audio"')
    expect(video).toContain('aria-pressed="true"')
  })

  it('is disabled with a reason when there is no video', () => {
    const html = button({ hasVideo: false })
    expect(html).toContain('disabled=""')
    expect(html).toContain('title="No video for this song"')
  })

  it('stays clickable and busy while switching', () => {
    const html = button({ isSwitching: true })
    expect(html).toContain('aria-busy="true"')
    expect(html).not.toContain('disabled=""')
  })
})

function Probe() {
  const mode = useMusicMode()
  return <button type="button" onClick={mode.onToggle} />
}

let onIntent = () => {}
function Intent() {
  onIntent = useMusicMode().onIntent
  return null
}

describe('the video gets ready when a click is likely', () => {
  it('once, and only when there is a video to switch to', () => {
    const fetcher = vi.fn(async () => new Response('ab'))
    vi.stubGlobal('fetch', fetcher)
    const host = document.createElement('div')
    const root = createRoot(host)
    flushSync(() => root.render(<Intent />))
    patchMusicSession({ musicId: 77, mode: 'audio', hasVideo: false })
    onIntent()
    expect(fetcher).not.toHaveBeenCalled()
    patchMusicSession({ hasVideo: true })
    onIntent()
    onIntent()
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher).toHaveBeenCalledWith('/media/music/77/video', {
      headers: { 'x-music-warm': '1' },
    })
    root.unmount()
    vi.unstubAllGlobals()
  })
})

describe('useMusicMode', () => {
  let root: Root
  let host: HTMLElement
  const setMode = vi.spyOn(musicControls, 'setMode')

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    host = document.createElement('div')
    root = createRoot(host)
    setMode.mockResolvedValue(true)
    patchMusicSession({
      mode: 'audio',
      pendingMode: undefined,
      hasVideo: true,
      isSwitching: false,
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    setMode.mockClear()
  })

  it('asks the engine for the opposite mode', async () => {
    await act(async () => root.render(<Probe />))
    await act(async () => host.querySelector('button')?.click())
    expect(setMode).toHaveBeenCalledWith('video')
    await act(async () =>
      patchMusicSession({ pendingMode: 'video', isSwitching: true })
    )
    await act(async () => host.querySelector('button')?.click())
    expect(setMode).toHaveBeenLastCalledWith('audio')
  })
})

describe('MobileBar thumbnail', () => {
  const music = { kind: 'music', payload: { mode: 'audio' } } as never
  it('follows the session mode, not the payload', () => {
    expect(getThumb(music, false)).toBe('square')
    expect(getThumb(music, true)).toBe('video')
  })
  it('keeps manga portrait and other kinds video', () => {
    expect(getThumb({ kind: 'manga' } as never, true)).toBe('portrait')
    expect(getThumb({ kind: 'episode' } as never, false)).toBe('video')
  })
})
