/**
 * The three titles of the AniParty ticket.
 *
 * @module domains/party/__tests__/components/party-ticket-picks
 */
import { describe, expect, it } from 'vitest'
import { toTicketPicks } from '@party/components/party-ticket/picks'
import { parsePlayerPage } from '@party/utils/parse-player-page'

describe('toTicketPicks', () => {
  it('gives each pick a playback path the room can open', () => {
    const picks = toTicketPicks({
      anime: { malId: 16498, title: 'Attack on Titan', imageUrl: '/a' },
      song: {
        id: 7,
        title: 'Guren no Yumiya',
        coverUrl: '/s',
        artists: [{ name: 'Linked Horizon' }],
      },
      chapter: {
        malId: 2,
        title: 'Berserk',
        chapterId: 41,
        chapterNumber: 1,
        imageUrl: '/m',
      },
    })
    expect(picks.map(({ kind }) => kind)).toEqual([
      'episode',
      'song',
      'chapter',
    ])
    expect(picks.map(({ path }) => parsePlayerPage(path)?.kind)).toEqual([
      'episode',
      'music',
      'manga',
    ])
  })

  it('drops a kind without a title', () => {
    expect(toTicketPicks({})).toEqual([])
  })
})
