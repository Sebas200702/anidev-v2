/**
 * Video element events bridged to engine events, recorder and session.
 *
 * @module domains/player/__tests__/engines/episode/video-events
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import {
  episodeSessionStore,
  patchSession,
  resetSession,
} from '@player/engines/episode/session'
import { bindVideoEvents } from '@player/engines/episode/video-events'
import {
  PIP_ENTER_EVENT,
  PIP_LEAVE_EVENT,
  pipStore,
} from '@player/engines/episode/pip'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeVideo } from '@player/__tests__/helpers/video'

const setup = () => {
  const video = new FakeVideo()
  const recorder = {
    onTimeUpdate: vi.fn(),
    onEnded: vi.fn(),
    onPause: vi.fn(),
    flush: vi.fn(),
  }
  const watchCues = vi.fn()
  const ctx = { video, recorder, watchCues } as unknown as EpisodeContext
  const emit = vi.fn()
  const store = createPlayerStore()
  const unbind = bindVideoEvents(ctx, emit, store)
  const fire = (type: string) => video.dispatchEvent(new Event(type))
  return { video, recorder, watchCues, emit, store, unbind, fire }
}

beforeEach(() => resetSession())

describe('bindVideoEvents', () => {
  it('emits timeupdate and feeds the recorder with position and duration', () => {
    const { video, recorder, emit, fire } = setup()
    video.currentTime = 12
    video.duration = 100
    fire('timeupdate')
    expect(emit).toHaveBeenCalledWith({ type: 'timeupdate' })
    expect(recorder.onTimeUpdate).toHaveBeenCalledWith(12, 100)
  })

  it('reports a duration of 0 while it is unknown', () => {
    const { video, recorder, fire } = setup()
    video.currentTime = 3
    video.duration = Number.NaN
    fire('ended')
    expect(recorder.onEnded).toHaveBeenCalledWith(3, 0)
  })

  it('clears buffering and the resume prompt when playing starts', () => {
    const { emit, fire } = setup()
    patchSession({
      isBuffering: true,
      resume: { prompt: 'ask', savedAt: 40 },
    })
    fire('playing')
    const { isBuffering, resume } = episodeSessionStore.getState()
    expect(isBuffering).toBe(false)
    expect(resume).toEqual({ prompt: 'none', savedAt: 0 })
    expect(emit).toHaveBeenCalledWith({ type: 'statuschange' })
  })

  it('keeps a non-ask resume state untouched when playing', () => {
    const { fire } = setup()
    patchSession({ resume: { prompt: 'auto', savedAt: 9 } as never })
    fire('playing')
    expect(episodeSessionStore.getState().resume.savedAt).toBe(9)
  })

  it('records a pause only when the video has not ended', () => {
    const { video, recorder, emit, fire } = setup()
    fire('pause')
    expect(recorder.onPause).toHaveBeenCalledTimes(1)
    video.ended = true
    fire('pause')
    expect(recorder.onPause).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledTimes(2)
  })

  it('toggles buffering on waiting and canplay', () => {
    const { fire } = setup()
    fire('waiting')
    expect(episodeSessionStore.getState().isBuffering).toBe(true)
    fire('canplay')
    expect(episodeSessionStore.getState().isBuffering).toBe(false)
  })

  it('swaps subtitle modes around picture-in-picture', () => {
    const { video, watchCues, fire } = setup()
    const track = { kind: 'subtitles', mode: 'hidden' }
    video.textTracks = [track]
    fire('enterpictureinpicture')
    expect(track.mode).toBe('showing')
    fire('leavepictureinpicture')
    expect(track.mode).toBe('hidden')
    expect(watchCues).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['enterpictureinpicture', 'leavepictureinpicture'],
    [PIP_ENTER_EVENT, PIP_LEAVE_EVENT],
  ])('says the video floats between %s and %s', (enter, leave) => {
    const { fire, unbind } = setup()
    fire(enter)
    expect(pipStore.getState().isOpen).toBe(true)
    // A new episode resets the session while the window stays open.
    resetSession()
    expect(pipStore.getState().isOpen).toBe(true)
    fire(leave)
    expect(pipStore.getState().isOpen).toBe(false)
    fire(enter)
    unbind()
    expect(pipStore.getState().isOpen).toBe(false)
  })

  it('mirrors the playback rate into the player store', () => {
    const { video, store, fire } = setup()
    video.playbackRate = 1.75
    fire('ratechange')
    expect(store.getState().playback.rate).toBe(1.75)
  })

  it('flushes the recorder on pagehide and stops after unbinding', () => {
    const target = new EventTarget()
    vi.stubGlobal('window', target)
    const { video, recorder, unbind } = setup()
    video.currentTime = 7
    video.duration = 70
    target.dispatchEvent(new Event('pagehide'))
    expect(recorder.flush).toHaveBeenCalledWith(7, 70)
    unbind()
    target.dispatchEvent(new Event('pagehide'))
    expect(recorder.flush).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('stops reacting after unbinding', () => {
    const { emit, unbind, fire } = setup()
    unbind()
    fire('timeupdate')
    fire('ended')
    expect(emit).not.toHaveBeenCalled()
  })
})
