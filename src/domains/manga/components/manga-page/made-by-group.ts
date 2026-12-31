/**
 * Who makes a manga: its authors by credit and the magazines that run it.
 *
 * @module domains/manga/components/manga-page/made-by-group
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { InfoBlock, InfoGroup } from '@components/info-card/types'
import { SERIALIZATION_ROLE } from '@manga/utils/manga-page'
import type { MangaPage } from '@manga/services/manga-page'
import { getMagazineLogo } from '@producer/utils/magazine-logo'
import { buildPersonHref } from '@people/utils/people-href'
import { buildNamedEntityHref } from '@utils/entity-route'
import { formatPersonName } from '@utils/person-name'

const AUTHOR_ROLE = /story|art/i

const authorBlocks = ({ full }: MangaPage): InfoBlock[] => {
  const authors = full.staff.filter(({ role }) => AUTHOR_ROLE.test(role ?? ''))
  const roles = [...new Set(authors.map(({ role }) => role))]
  return roles.map((role) => ({
    kind: 'words',
    label: role,
    words: authors
      .filter((author) => author.role === role)
      .map(({ staffId, name }) => ({
        name: formatPersonName(name),
        href: buildPersonHref({ malId: staffId, name }),
      })),
  }))
}

/** The magazine's own logo; without one the card draws its initials. */
const magazineArt = (name: string) => {
  const logo = getMagazineLogo(name)
  return logo ? { imageUrl: logo.src, isLogo: true } : {}
}

const magazineBlock = (
  { full, publication }: MangaPage,
  locale?: Locale
): InfoBlock => {
  const publisher = publication?.publishers.find(
    ({ type }) => type === 'Original'
  )?.name
  const meta = [translator(locale)('Magazine'), publisher]
    .filter(Boolean)
    .join(' · ')
  const linked = full.publishers
    .filter(({ role, name }) => role === SERIALIZATION_ROLE && name)
    .map(({ producerId, name }) => ({
      title: name,
      meta,
      href: buildNamedEntityHref('magazine', producerId, name),
      ...magazineArt(name),
    }))
  const named = full.serialization
    ? [{ title: full.serialization, meta, ...magazineArt(full.serialization) }]
    : []
  return { kind: 'cards', cards: linked.length ? linked : named }
}

export const buildMadeByGroup = (
  page: MangaPage,
  locale?: Locale
): InfoGroup => ({
  title: 'Made by',
  blocks: [...authorBlocks(page), magazineBlock(page, locale)],
})
