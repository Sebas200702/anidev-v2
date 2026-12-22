/**
 * What someone sees of a room before going in.
 *
 * @module domains/party/services/preview/types
 */
import type { PublicPartyRoom, RoomPeople } from '@party/repositories/room'
import type { PartyMediaItem } from '@party/schemas'

/** What the room plays at the moment the preview was built. */
export interface RoomNowPlaying
  extends Pick<
    PartyMediaItem,
    'kind' | 'title' | 'subtitle' | 'artworkUrl' | 'durationSeconds'
  > {
  /** Seconds, or the page index of a chapter. */
  position: number
  isPlaying: boolean
}

/** A room as the lobby and the door show it. */
export interface PartyRoomPreview extends PublicPartyRoom, RoomPeople {
  nowPlaying: RoomNowPlaying | null
  /** Title that follows and how many wait in total. */
  upNext: { title: string; count: number } | null
}
