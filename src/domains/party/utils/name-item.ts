/**
 * Says what an item is and whose: the anime of an episode, the artist of a
 * song, the manga of a chapter.
 *
 * @module domains/party/utils/name-item
 */
import type { PartyMediaItem } from '@party/schemas'
import { plain, type Say } from './say'

type Named = Pick<PartyMediaItem, 'kind' | 'title' | 'subtitle' | 'payload'>

const join = (...parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join(' · ')

const nameEpisode = ({ title, subtitle, payload }: Named, say: Say) => {
  const { number } = payload
  const isKnown = typeof number === 'number'
  // Many episodes have no title of their own.
  const isPlain = isKnown && /^(episode|ep\.?)\s*\d+$/i.test(title)
  const place = isKnown && say('Ep {number}', { number })
  return join(subtitle, place, !isPlain && title)
}

/** "Frieren · Ep 3 · Killing Magic", "Anytime Anywhere by milet". */
export const nameItem = (item: Named, say: Say = plain): string => {
  const { kind, title, subtitle } = item
  if (kind === 'episode') return nameEpisode(item, say)
  if (kind === 'music')
    return subtitle
      ? say('{title} by {artist}', { title, artist: subtitle })
      : title
  if (kind === 'trailer') return join(subtitle, say('Trailer'), title)
  return join(title, subtitle)
}

/** What several items of a kind may share, and how to say it. */
const GROUPS: Record<
  Named['kind'],
  [string, (item: Named) => string | undefined]
> = {
  episode: ['{count} episodes of {title}', ({ subtitle }) => subtitle],
  music: ['{count} songs by {title}', ({ subtitle }) => subtitle],
  trailer: ['{count} trailers of {title}', ({ subtitle }) => subtitle],
  manga: ['{count} chapters of {title}', ({ title }) => title],
}

/** "12 episodes of Frieren", or the first one "and 2 more". */
export const nameItems = (
  items: readonly Named[],
  say: Say = plain
): string | undefined => {
  const [first] = items
  if (!first) return
  if (items.length === 1) return nameItem(first, say)
  const [group, ownerOf] = GROUPS[first.kind]
  const owner = ownerOf(first)
  const isGroup =
    owner &&
    items.every((item) => item.kind === first.kind && ownerOf(item) === owner)
  return isGroup
    ? say(group, { count: items.length, title: owner })
    : say('{title} and {count} more', {
        title: nameItem(first, say),
        count: items.length - 1,
      })
}
