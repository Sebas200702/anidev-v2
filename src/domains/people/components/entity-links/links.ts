/**
 * The external links of an entity, as the words of its information card.
 *
 * @module domains/people/components/entity-links/links
 */
import type { InfoGroup } from '@components/info-card/types'
import { type AccountLink, dedupeLinks } from '@people/utils/link-list'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

const SHOWN = 8

/** One link per destination, opening a new tab; past eight behind "Show all". */
export const buildLinksGroup = (
  links: AccountLink[],
  locale?: Locale
): InfoGroup => ({
  title: 'Links',
  blocks: [
    {
      kind: 'words',
      shown: SHOWN,
      words: dedupeLinks(links).map(({ label, href }) => ({
        name: label.replace(
          /^Official website/,
          translator(locale)('Official website')
        ),
        href,
        external: true,
      })),
    },
  ],
})
