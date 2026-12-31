/**
 * Words the English of an item name the server composed (what someone asks
 * for), for whoever reads it. Titles stay as they are.
 *
 * @module domains/party/utils/localize-item-name
 */
import type { Say } from './say'

const GROUPED = /^(\d+) (episodes of|songs by|trailers of|chapters of) (.+)$/
const AND_MORE = /^(.+) and (\d+) more$/

const GROUPS: Record<string, string> = {
  'episodes of': '{count} episodes of {title}',
  'songs by': '{count} songs by {title}',
  'trailers of': '{count} trailers of {title}',
  'chapters of': '{count} chapters of {title}',
}

const localizeOne = (name: string, say: Say): string =>
  name
    .split(' · ')
    .map((part) => (part === 'Trailer' ? say('Trailer') : part))
    .join(' · ')

/** "12 episodes of Frieren" or "X and 2 more", in the reader's words. */
export const localizeItemName = (name: string, say: Say): string => {
  const grouped = GROUPED.exec(name)
  if (grouped)
    return say(GROUPS[grouped[2]], { count: grouped[1], title: grouped[3] })
  const more = AND_MORE.exec(name)
  if (more)
    return say('{title} and {count} more', {
      title: localizeOne(more[1], say),
      count: more[2],
    })
  return localizeOne(name, say)
}
