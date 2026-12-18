/**
 * @module domains/player/__tests__/components/tab-change
 */
import { pickTabChangeAction } from '@player/components/MediaShell/tab-change'
import { describe, expect, it } from 'vitest'

describe('pickTabChangeAction', () => {
  it('does nothing while it keeps playing', () =>
    expect(pickTabChangeAction('play', 'playing', 'episode')).toBeUndefined())
  it('pauses what plays', () =>
    expect(pickTabChangeAction('pause', 'playing', 'music')).toBe('pause'))
  it('floats an episode', () =>
    expect(pickTabChangeAction('float', 'playing', 'episode')).toBe('float'))
  it('has no floating window for songs or chapters, so they keep playing', () => {
    expect(pickTabChangeAction('float', 'playing', 'music')).toBeUndefined()
    expect(pickTabChangeAction('float', 'playing', 'manga')).toBeUndefined()
  })
  it('leaves what is not playing alone', () =>
    expect(pickTabChangeAction('pause', 'paused', 'episode')).toBeUndefined())
})
