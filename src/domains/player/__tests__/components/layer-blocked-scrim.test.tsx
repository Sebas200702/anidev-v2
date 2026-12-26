// @vitest-environment happy-dom
/**
 * What the scrim over a failed player says.
 *
 * @module domains/player/__tests__/components/layer-blocked-scrim
 */
import { LayerBlockedScrim } from '@player/components/MediaShell/LayerBlockedScrim'
import { patchSession, resetSession } from '@player/engines/episode/session'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@player/engines/episode/session', async (original) => {
  const actual =
    await original<typeof import('@player/engines/episode/session')>()
  return {
    ...actual,
    // Server rendering reads the initial state; the test wants the live one.
    useEpisodeSession: (
      select: (
        state: ReturnType<typeof actual.episodeSessionStore.getState>
      ) => unknown
    ) => select(actual.episodeSessionStore.getState()),
  }
})

const draw = () => renderToStaticMarkup(<LayerBlockedScrim status="error" />)

afterEach(() => resetSession())

describe('LayerBlockedScrim', () => {
  it('offers a retry when playback failed', () => {
    expect(draw()).toContain('Retry')
  })

  it('says an unreleased episode has not aired, without retry', () => {
    patchSession({ isNotAired: true })
    expect(draw()).toContain('This episode has not aired yet')
    expect(draw()).not.toContain('Retry')
  })
})
