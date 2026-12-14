// @vitest-environment happy-dom
/**
 * The dock frame follows the music mode: a lyrics box in audio mode, the
 * 16:9 frame in video mode (S5 of `odd/tasks/player-music.md`).
 *
 * @module domains/player/__tests__/components/use-music-frame
 */
import { useMusicFrame } from '@player/components/MediaShell/use-music-frame'
import {
  musicSessionStore,
  patchMusicSession,
} from '@player/engines/audio/session/store'
import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '../helpers/mount'

function Probe({
  element,
  isMusic,
}: {
  element: HTMLElement
  isMusic: boolean
}) {
  useMusicFrame(element, isMusic)
  return null
}

const initial = musicSessionStore.getState()
afterEach(() => musicSessionStore.setState(initial, true))

describe('useMusicFrame', () => {
  it('marks the dock with the music mode and follows its changes', () => {
    const dock = document.createElement('div')
    mount(<Probe element={dock} isMusic />)
    expect(dock.dataset.musicMode).toBe('audio')
    act(() => patchMusicSession({ mode: 'video' }))
    expect(dock.dataset.musicMode).toBe('video')
  })

  it('leaves the dock alone for other kinds', () => {
    const dock = document.createElement('div')
    dock.dataset.musicMode = 'audio'
    mount(<Probe element={dock} isMusic={false} />)
    expect(dock.dataset.musicMode).toBeUndefined()
  })
})
