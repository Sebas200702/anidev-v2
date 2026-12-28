/**
 * The external links of an entity, as the words of its information card.
 *
 * @module domains/people/components/entity-links/links
 */
import type { InfoGroup } from '@components/info-card/types'
import { type AccountLink, dedupeLinks } from '@people/utils/link-list'

const SHOWN = 8

/** One link per destination, opening a new tab; past eight behind "Show all". */
export const buildLinksGroup = (links: AccountLink[]): InfoGroup => ({
  title: 'Links',
  blocks: [
    {
      kind: 'words',
      shown: SHOWN,
      words: dedupeLinks(links).map(({ label, href }) => ({
        name: label,
        href,
        external: true,
      })),
    },
  ],
})
