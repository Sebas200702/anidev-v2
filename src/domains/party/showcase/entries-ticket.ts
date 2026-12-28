/**
 * Showcase entry of the closing CTA of the AniParty lobby.
 *
 * @module domains/party/showcase/entries-ticket
 */
import type { ShowcaseEntry } from '@components/showcase'
import { PartyTicket, toTicketPicks } from '@party/components/party-ticket'

export const partyTicketEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'party-ticket',
    title: 'PartyTicket',
    owner: 'party',
    summary: 'Closing CTA of /party: print the ticket of a new room.',
    component: PartyTicket,
    fixture: {
      picks: toTicketPicks({
        anime: {
          malId: 16498,
          title: 'Attack on Titan',
          imageUrl: '/media/anime/16498/poster/large',
        },
        song: {
          id: 1,
          title: 'Guren no Yumiya',
          coverUrl: '/media/music/1/cover',
          artists: [{ name: 'Linked Horizon' }],
        },
        chapter: {
          malId: 2,
          title: 'Berserk',
          chapterId: 41,
          chapterNumber: 1,
          imageUrl: '/media/manga/2/cover/large',
        },
      }),
      createModalId: 'create-party-room',
      signInHref: '/login',
    },
    controls: [{ name: 'picks', label: 'Picks', kind: 'json' }],
  },
]
