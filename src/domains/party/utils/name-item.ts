/**
 * Says what an item is and whose: the anime of an episode, the artist of a
 * song, the manga of a chapter.
 *
 * @module domains/party/utils/name-item
 */
import type { PartyMediaItem } from '@party/schemas'

type Named = Pick<PartyMediaItem, 'kind' | 'title' | 'subtitle' | 'payload'>

const join = (...parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join(' · ')

const nameEpisode = ({ title, subtitle, payload }: Named) => {
  const { number } = payload
  const isKnown = typeof number === 'number'
  // Many episodes have no title of their own.
  const isPlain = isKnown && /^(episode|ep\.?)\s*\d+$/i.test(title)
  return join(subtitle, isKnown && `Ep ${number}`, !isPlain && title)
}

/** "Frieren · Ep 3 · Killing Magic", "Anytime Anywhere by milet". */
export const nameItem = (item: Named): string => {
  const { kind, title, subtitle } = item
  if (kind === 'episode') return nameEpisode(item)
  if (kind === 'music') return subtitle ? `${title} by ${subtitle}` : title
  if (kind === 'trailer') return join(subtitle, 'Trailer', title)
  return join(title, subtitle)
}

/** What several items of a kind may share, and how to say it. */
const GROUPS: Record<
  Named['kind'],
  [string, (item: Named) => string | undefined]
> = {
  episode: ['episodes of', ({ subtitle }) => subtitle],
  music: ['songs by', ({ subtitle }) => subtitle],
  trailer: ['trailers of', ({ subtitle }) => subtitle],
  manga: ['chapters of', ({ title }) => title],
}

/** "12 episodes of Frieren", or the first one "and 2 more". */
export const nameItems = (items: readonly Named[]): string | undefined => {
  const [first] = items
  if (!first) return
  if (items.length === 1) return nameItem(first)
  const [label, ownerOf] = GROUPS[first.kind]
  const owner = ownerOf(first)
  const isGroup =
    owner &&
    items.every((item) => item.kind === first.kind && ownerOf(item) === owner)
  return isGroup
    ? `${items.length} ${label} ${owner}`
    : `${nameItem(first)} and ${items.length - 1} more`
}
