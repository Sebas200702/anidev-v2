/**
 * The three picks of the news closing CTA.
 *
 * @module domains/news/__tests__/components/news-cta-picks
 */
import { describe, expect, it } from 'vitest'
import { buildNewsPicks } from '@news/components/news-cta/picks'

const episode = (malId: number, date: string, score: number) => ({
  malId,
  title: `Anime ${malId}`,
  date,
  score,
  episode: 13,
  artUrl: '/art',
})

describe('buildNewsPicks', () => {
  it('takes the latest aired episode, chapter and the first opening', () => {
    const picks = buildNewsPicks({
      today: '2026-12-27',
      episodes: [
        episode(1, '2026-12-26', 9),
        episode(2, '2026-12-27', 7),
        episode(3, '2026-12-28', 10),
      ],
      chapters: [
        {
          malId: 13,
          title: 'One Piece',
          date: '2026-12-27',
          score: 9,
          posterUrl: '/cover',
        },
      ],
      songs: [
        {
          id: 5,
          title: 'Song',
          coverUrl: '/c',
          audioUrl: '/media/music/5/audio',
          isPlayable: true,
          artists: [{ name: 'Yorushika' }],
          anime: { title: 'Kusuriya' },
        },
      ],
    })
    expect(picks.watch?.line).toBe('Anime 2 · Episode 13')
    expect(picks.read?.line).toBe('One Piece · new chapter')
    expect(picks.play?.line).toBe('Yorushika · Kusuriya opening')
  })

  it('leaves out what has no data', () => {
    expect(
      buildNewsPicks({
        today: '2026-12-27',
        episodes: [],
        chapters: [],
        songs: [],
      })
    ).toEqual({})
  })
})
