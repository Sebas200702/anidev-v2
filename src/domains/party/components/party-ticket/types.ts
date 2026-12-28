/**
 * Shapes of the AniParty ticket.
 *
 * @module domains/party/components/party-ticket/types
 */

export interface TicketPick {
  kind: 'episode' | 'song' | 'chapter'
  /** `Episode`. */
  label: string
  title: string
  /** `Episode 1`, the artist of a song, `Chapter 1`. */
  detail: string
  imageUrl: string
  /** Page of the title, for who has no scripts. */
  href: string
  /** Playback page the new room opens. */
  path: string
}

export interface PartyTicketProps {
  picks: TicketPick[] | Promise<TicketPick[]>
  /** `id` of the dialog that opens a room. */
  createModalId: string
  /** Where "Create the room" leads without scripts. */
  signInHref: string
}

export interface TicketSources {
  anime?: { malId: number; title: string; imageUrl: string }
  song?: {
    id: number
    title: string
    coverUrl: string
    artists: readonly { name: string }[]
  }
  chapter?: {
    malId: number
    title: string
    chapterId: number
    chapterNumber: number
    imageUrl: string
  }
}
