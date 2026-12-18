/**
 * @module domains/player/__tests__/components/fullscreen-start
 */
import { shouldStartFullscreen } from '@player/components/MediaShell/fullscreen-start'
import { describe, expect, it } from 'vitest'

const base = {
  isEnabled: true,
  kind: 'episode' as const,
  status: 'playing' as const,
  uid: 'e1',
  handledUid: undefined as string | undefined,
  isFullscreen: false,
}

describe('shouldStartFullscreen', () => {
  it('goes full screen when an episode starts playing', () =>
    expect(shouldStartFullscreen(base)).toBe(true))
  it('does nothing when it is off', () =>
    expect(shouldStartFullscreen({ ...base, isEnabled: false })).toBe(false))
  it('is only for episodes', () => {
    expect(shouldStartFullscreen({ ...base, kind: 'music' })).toBe(false)
    expect(shouldStartFullscreen({ ...base, kind: 'manga' })).toBe(false)
  })
  it('waits for the episode to play', () =>
    expect(shouldStartFullscreen({ ...base, status: 'loading' })).toBe(false))
  it('asks once per episode, so leaving full screen sticks', () =>
    expect(shouldStartFullscreen({ ...base, handledUid: 'e1' })).toBe(false))
  it('does nothing when it already is full screen', () =>
    expect(shouldStartFullscreen({ ...base, isFullscreen: true })).toBe(false))
})
