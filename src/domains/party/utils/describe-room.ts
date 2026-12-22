/**
 * Short lines about a room for its card and its door.
 *
 * @module domains/party/utils/describe-room
 */
type MediaKind = 'episode' | 'music' | 'trailer' | 'manga'

const VERBS: Record<MediaKind, string> = {
  episode: 'watching',
  trailer: 'watching',
  music: 'listening',
  manga: 'reading',
}

export const KIND_LABELS: Record<MediaKind, string> = {
  episode: 'Episode',
  trailer: 'Trailer',
  music: 'Song',
  manga: 'Manga',
}

/** "12 listening"; "3 inside" when nothing plays. */
export const describeCrowd = (count: number, kind?: MediaKind): string =>
  `${count} ${kind ? VERBS[kind] : 'inside'}`

/** "Ari and 4 others are inside". */
export const describePeople = (
  people: readonly { name: string }[],
  count: number
): string => {
  const [first] = people
  if (!first) return 'Nobody is inside right now'
  if (count <= 1) return `${first.name} is inside`
  const others = count - 1
  return `${first.name} and ${others} ${others === 1 ? 'other' : 'others'} are inside`
}

/** The code in two halves, easier to read aloud: `K7MX 4QPT`. */
export const spaceCode = (code: string): string =>
  `${code.slice(0, 4)} ${code.slice(4)}`
