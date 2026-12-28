/**
 * The rounds of the music quiz.
 *
 * @module domains/music/__tests__/components/music-quiz-rounds
 */
import { describe, expect, it } from 'vitest'
import { buildQuizRounds } from '@music/components/music-cta/rounds'
import type { MusicCard } from '@music/types'

const song = (id: number, over: Partial<MusicCard> = {}): MusicCard => ({
  id,
  title: `Song ${id}`,
  type: 'opening',
  typeCode: 'OP',
  artists: [{ id, name: `Artist ${id}`, malId: null }],
  coverUrl: `/media/music/${id}/cover`,
  audioUrl: `/media/music/${id}/audio`,
  duration: 90,
  streams: [],
  anime: { malId: 100 - id, title: `Anime ${100 - id}` },
  isPlayable: true,
  ...over,
})
const songs = [1, 2, 3, 4, 5].map((id) => song(id))

describe('buildQuizRounds', () => {
  it('offers four anime, the right one among them, in an order that does not tell', () => {
    const [first] = buildQuizRounds(songs)
    expect(first?.choices).toHaveLength(4)
    const ids = first?.choices.map(({ animeId }) => animeId) ?? []
    expect(ids).toContain(first?.answerId)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
  })

  it('leaves out songs without audio or without an anime', () => {
    const rounds = buildQuizRounds([
      ...songs,
      song(6, { isPlayable: false }),
      song(7, { audioUrl: '' }),
      song(8, { anime: null }),
    ])
    expect(rounds.map(({ musicId }) => musicId)).toEqual([1, 2, 3, 4, 5])
  })

  it('has no round with fewer than four anime', () => {
    expect(buildQuizRounds(songs.slice(0, 3))).toEqual([])
  })
})
