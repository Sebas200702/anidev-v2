/**
 * The playing source's own skip segments win over the fetched ones.
 *
 * @module domains/player/__tests__/engines/episode
 */
import type { SkipSegment } from '@anime/services/skip-times'
import { loadChapters } from '@player/engines/episode/load-chapters'
import { mergeSkipSegments } from '@player/engines/episode/chapters'
import type { EpisodeContext } from '@player/engines/episode/context'
import { episodeSessionStore } from '@player/engines/episode/session'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { episodeItem, hlsSource } from '@player/__tests__/helpers/episode'

const segment = (
  kind: SkipSegment['kind'],
  startSeconds: number,
  endSeconds: number
): SkipSegment => ({ kind, startSeconds, endSeconds })

const fetched = [
  segment('Recap', 0, 60),
  segment('Opening', 70, 160),
  segment('Ending', 1300, 1390),
]
const own = [{ kind: 'Opening' as const, startSeconds: 100, endSeconds: 190 }]

describe('mergeSkipSegments', () => {
  it('returns the fetched segments for a source without its own', () => {
    expect(mergeSkipSegments(undefined, fetched, 1440)).toEqual(fetched)
  })

  it('lets the source win per kind and fills the kinds it lacks', () => {
    expect(mergeSkipSegments(own, fetched, 1440)).toEqual([
      own[0],
      fetched[0],
      fetched[2],
    ])
  })

  it('drops a segment ending more than 2 s past the duration', () => {
    const late = [segment('Ending', 1350, 1442.5)]
    expect(mergeSkipSegments(late, fetched, 1440)).toEqual(fetched)
  })

  it('clamps a segment ending within 2 s past the duration', () => {
    const late = [segment('Ending', 1350, 1442)]
    expect(mergeSkipSegments(late, [], 1440)).toEqual([
      segment('Ending', 1350, 1440),
    ])
  })
})

describe('loadChapters with source segments', () => {
  const load = async (
    source: EpisodePlaybackSource,
    fetchSegments: () => Promise<readonly SkipSegment[]>
  ) => {
    const ctx = {
      item: episodeItem(),
      controller: new AbortController(),
      playing: source,
    } as unknown as EpisodeContext
    await loadChapters(ctx, 1440, fetchSegments)
    return episodeSessionStore
      .getState()
      .chapters.filter((chapter) => !chapter.title.startsWith('Part'))
      .map(({ title, start }) => [title, start])
  }

  beforeEach(() => episodeSessionStore.setState({ chapters: [] }))

  it('publishes the source opening and the fetched ending', async () => {
    expect(
      await load({ ...hlsSource, skipTimes: own }, async () => [
        segment('Opening', 70, 160),
        segment('Ending', 1300, 1390),
      ])
    ).toEqual([
      ['Opening', 100],
      ['Ending', 1300],
    ])
  })

  it('still shows the source segments when the fetch fails', async () => {
    expect(
      await load({ ...hlsSource, skipTimes: own }, async () => {
        throw new Error('down')
      })
    ).toEqual([['Opening', 100]])
  })

  it('still shows the source segments when nothing is fetched', async () => {
    expect(
      await load({ ...hlsSource, skipTimes: own }, async () => [])
    ).toEqual([['Opening', 100]])
  })
})
