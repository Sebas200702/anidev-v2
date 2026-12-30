/**
 * Short lines about a room for its card and its door.
 *
 * @module domains/party/utils/describe-room
 */
import { plain, type Say } from '@party/utils/say'
type MediaKind = 'episode' | 'music' | 'trailer' | 'manga'

const CROWDS: Record<MediaKind, string> = {
  episode: '{count} watching',
  trailer: '{count} watching',
  music: '{count} listening',
  manga: '{count} reading',
}

export const KIND_LABELS: Record<MediaKind, string> = {
  episode: 'Episode',
  trailer: 'Trailer',
  music: 'Song',
  manga: 'Manga',
}

/** "12 listening"; "3 inside" when nothing plays. */
export const describeCrowd = (
  count: number,
  kind?: MediaKind,
  say: Say = plain
): string => say(kind ? CROWDS[kind] : '{count} inside', { count })

/** "Ari and 4 others are inside". */
export const describePeople = (
  people: readonly { name: string }[],
  count: number,
  say: Say = plain
): string => {
  const [first] = people
  if (!first) return say('Nobody is inside right now')
  const { name } = first
  if (count <= 1) return say('{name} is inside', { name })
  const others = count - 1
  return say(
    others === 1
      ? '{name} and {count} other are inside'
      : '{name} and {count} others are inside',
    { name, count: others }
  )
}

/** The code in two halves, easier to read aloud: `K7MX 4QPT`. */
export const spaceCode = (code: string): string =>
  `${code.slice(0, 4)} ${code.slice(4)}`
