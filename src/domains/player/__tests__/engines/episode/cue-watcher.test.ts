/**
 * Unit tests for the active-cue watcher fed by the hidden text track (E11).
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it, vi } from 'vitest'
import { createCueWatcher } from '@player/engines/episode/captions'

const fakeTrack = (kind = 'subtitles', mode = 'hidden') =>
  Object.assign(new EventTarget(), { kind, mode, activeCues: [] as unknown[] })

const fakeVideo = (tracks: ReturnType<typeof fakeTrack>[]) =>
  Object.assign(new EventTarget(), {
    textTracks: tracks,
  }) as unknown as HTMLVideoElement

const vtt = (text: string) => ({
  text,
  line: 'auto',
  snapToLines: true,
  position: 'auto',
  size: 100,
  align: 'center',
})

describe('createCueWatcher', () => {
  it('emits the active cues of the hidden subtitle track', () => {
    const track = fakeTrack()
    const emit = vi.fn()
    createCueWatcher(fakeVideo([track]), emit).watch()
    track.activeCues = [vtt('hola')]
    track.dispatchEvent(new Event('cuechange'))
    expect(emit).toHaveBeenLastCalledWith([
      expect.objectContaining({ text: 'hola' }),
    ])
  })

  it('ignores disabled tracks and non-subtitle tracks', () => {
    const off = fakeTrack('subtitles', 'disabled')
    const chapters = fakeTrack('chapters')
    const emit = vi.fn()
    createCueWatcher(fakeVideo([off, chapters]), emit).watch()
    off.activeCues = [vtt('x')]
    chapters.activeCues = [vtt('y')]
    off.dispatchEvent(new Event('cuechange'))
    chapters.dispatchEvent(new Event('cuechange'))
    expect(emit).toHaveBeenLastCalledWith([])
  })

  it('stops after dispose', () => {
    const track = fakeTrack()
    const emit = vi.fn()
    const watcher = createCueWatcher(fakeVideo([track]), emit)
    watcher.watch()
    watcher.dispose()
    emit.mockClear()
    track.dispatchEvent(new Event('cuechange'))
    expect(emit).not.toHaveBeenCalled()
  })

  it('strips ASS override blocks so they never show as text', () => {
    const track = fakeTrack()
    const emit = vi.fn()
    createCueWatcher(fakeVideo([track]), emit).watch()
    track.activeCues = [
      vtt("{\\an8}Beyond Journey's End"),
      vtt('{\\i1}a{\\i0} b'),
    ]
    track.dispatchEvent(new Event('cuechange'))
    expect(emit).toHaveBeenLastCalledWith([
      expect.objectContaining({ text: "Beyond Journey's End" }),
      expect.objectContaining({ text: 'a b' }),
    ])
  })

  it('repairs double-encoded cue text as a safety net', () => {
    const track = fakeTrack()
    const emit = vi.fn()
    createCueWatcher(fakeVideo([track]), emit).watch()
    track.activeCues = [vtt('cuÃ¡l â€” Â¿no?'), vtt('Ãngel')]
    track.dispatchEvent(new Event('cuechange'))
    expect(emit).toHaveBeenLastCalledWith([
      expect.objectContaining({ text: 'cuál — ¿no?' }),
      expect.objectContaining({ text: 'Ãngel' }),
    ])
  })
})
