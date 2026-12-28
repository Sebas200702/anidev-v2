/**
 * @module domains/party/components/room-card/describe
 */
import type { PartyRoomPreview } from '@party/services/preview'
import { describeCrowd, KIND_LABELS } from '@party/utils/describe-room'

/** The two lines of a tile: "Episode · 5 watching" and what plays. */
export const describeRoom = (
  count: number,
  nowPlaying: PartyRoomPreview['nowPlaying']
) => {
  const crowd = describeCrowd(count, nowPlaying?.kind)
  return {
    crowd: nowPlaying ? `${KIND_LABELS[nowPlaying.kind]} · ${crowd}` : crowd,
    playing: nowPlaying
      ? [nowPlaying.title, nowPlaying.subtitle].filter(Boolean).join(', ')
      : 'Picking what to play',
  }
}
