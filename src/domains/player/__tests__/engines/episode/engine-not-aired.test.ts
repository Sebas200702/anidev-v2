/**
 * The episode engine on an episode the server refuses to play.
 *
 * @module domains/player/__tests__/engines/episode/engine-not-aired
 */
import { createEpisodeEngine } from '@player/engines/episode'
import { episodeSessionStore } from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store'
import { describe, expect, it, vi } from 'vitest'
import { episodeItem } from '@player/__tests__/helpers/episode'
import { FakeVideo } from '@player/__tests__/helpers/video'

describe('episode engine on an unreleased episode', () => {
  it('fails once, says why and reports no source', async () => {
    const fetchImpl = vi.fn(
      async (url: string) =>
        new Response(JSON.stringify({ code: 'EPISODE_NOT_AIRED' }), {
          status: url.endsWith('/playback') ? 403 : 401,
        })
    )
    const report = vi.fn()
    const video = new FakeVideo()
    const engine = createEpisodeEngine({
      createVideo: () => video as unknown as HTMLVideoElement,
      store: createPlayerStore(),
      report,
      fetchImpl: fetchImpl as never,
    })
    await expect(
      engine.load(episodeItem(), { signal: new AbortController().signal })
    ).rejects.toMatchObject({ code: 'PLAYER_SOURCES_EXHAUSTED' })
    expect(episodeSessionStore.getState().isNotAired).toBe(true)
    const polls = fetchImpl.mock.calls.filter(([url]) =>
      url.endsWith('/playback')
    )
    expect(polls).toHaveLength(1)
    expect(report).not.toHaveBeenCalled()
    engine.destroy()
    expect(episodeSessionStore.getState().isNotAired).toBe(false)
  })
})
