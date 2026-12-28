/**
 * @module domains/party/components/room-card/describe
 */
import type { PartyRoomPreview } from '@party/services/preview'
import { describeCrowd, KIND_LABELS } from '@party/utils/describe-room'
import { plain, type Say } from '@party/utils/say'

/** The two lines of a tile: "Episode · 5 watching" and what plays. */
export const describeRoom = (
  count: number,
  nowPlaying: PartyRoomPreview['nowPlaying'],
  say: Say = plain
) => {
  const crowd = describeCrowd(count, nowPlaying?.kind, say)
  return {
    crowd: nowPlaying
      ? `${say(KIND_LABELS[nowPlaying.kind])} · ${crowd}`
      : crowd,
    playing: nowPlaying
      ? [nowPlaying.title, nowPlaying.subtitle].filter(Boolean).join(', ')
      : say('Picking what to play'),
  }
}
