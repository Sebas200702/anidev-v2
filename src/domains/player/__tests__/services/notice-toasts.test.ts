/**
 * Action outcomes of the players reach the toaster (T21, T22).
 *
 * @module domains/player/__tests__/services/notice-toasts
 */
import { patchMusicSession } from '@player/engines/audio/session'
import { patchSession } from '@player/engines/episode/session'
import { createSessionStore } from '@player/services/manga-session/store'
import {
  startNoticeToasts,
  watchChapterNotice,
} from '@player/services/notice-toasts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lastToast, toasts } from '@player/__tests__/helpers/feedback'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

let stop = () => {}
beforeEach(() => {
  vi.clearAllMocks()
  stop = startNoticeToasts()
})
afterEach(() => {
  stop()
  patchSession({ notice: undefined })
  patchMusicSession({ notice: undefined })
})

describe('notice toasts', () => {
  it('reports a failed server switch once, as an error', () => {
    patchSession({ notice: 'Could not switch to Server 2' })
    patchSession({ isSwitching: false })
    patchSession({ notice: undefined })
    expect(toasts()).toMatchObject([
      { kind: 'error', title: 'Could not switch to Server 2' },
    ])
  })

  it('says which chapter lacks the language', () => {
    const store = createSessionStore({ storage: undefined } as never)
    watchChapterNotice(store)
    store.setState({ languageNotice: 'Chapter 12 is not available in ES.' })
    expect(lastToast()).toMatchObject({
      kind: 'info',
      title: 'Chapter 12 is not available in ES',
    })
  })

  it.each([
    ['no-video', 'info', 'No video for this song'],
    ['video-failed', 'error', 'Could not load video'],
    ['switch-failed', 'error', "Couldn't switch"],
  ] as const)('words the music %s notice', (notice, kind, title) => {
    patchMusicSession({ notice })
    expect(lastToast()).toMatchObject({ kind, title })
  })
})
