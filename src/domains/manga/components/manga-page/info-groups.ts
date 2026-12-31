/**
 * The information card of a manga.
 *
 * @module domains/manga/components/manga-page/info-groups
 * @remarks Type and status are left to the hero's kicker.
 */
import type { Locale } from '@shared/i18n/locales'
import { formatFigure, pruneGroups } from '@components/info-card/helpers'
import type { InfoFact, InfoGroup } from '@components/info-card/types'
import type { MangaPage } from '@manga/services/manga-page'
import { buildPublicationRows } from '@manga/utils/manga-detail-view'
import { buildMangaInfoRows, buildMangaTags } from '@manga/utils/manga-page'
import { buildAdaptedGroup } from './adapted-group'
import { buildMadeByGroup } from './made-by-group'

const PUBLISHED_ROWS = ['Published', 'Chapters', 'Volumes']

const buildAudience = ({ full }: MangaPage, locale?: Locale): InfoGroup => ({
  title: 'Audience',
  blocks: [
    {
      kind: 'figure',
      value: formatFigure(full.members, locale),
      caption: 'members have it on a list',
    },
    {
      kind: 'stats',
      stats: [
        { label: 'Favorites', value: formatFigure(full.favorites, locale) },
      ],
    },
  ],
})

const buildDetails = (
  { full, publication }: MangaPage,
  locale?: Locale
): InfoGroup => {
  const rows = buildMangaInfoRows(full, locale)
  const released = buildPublicationRows(publication, locale)
  const pick = (labels: string[]) =>
    rows.filter(({ label }) => labels.includes(label))
  const titlesOf = (kind: string) =>
    full.titles
      .filter(({ type }) => type === kind)
      .map(({ title }) => title)
      .join(' / ')
  const facts: InfoFact[] = [
    ...pick(PUBLISHED_ROWS),
    ...released.filter(({ label }) => label === 'Latest chapter'),
    ...pick(['Source']),
    ...released.filter(({ label }) => label === 'Publisher'),
    ...released
      .filter(({ label }) => label === 'English')
      .map(({ value }) => ({ label: 'English publishers', value })),
    { label: 'English', value: titlesOf('english') },
    { label: 'Also known as', value: titlesOf('synonym') },
  ]
  return { title: 'Details', blocks: [{ kind: 'facts', facts }] }
}

const buildTags = ({ full }: MangaPage): InfoGroup => ({
  blocks: [
    {
      kind: 'words',
      label: 'Genres',
      words: buildMangaTags(full.genres, 'genre'),
    },
    {
      kind: 'words',
      label: 'Themes',
      words: buildMangaTags(full.themes, 'genre'),
    },
    {
      kind: 'words',
      label: 'Demographic',
      words: buildMangaTags(full.demographics, 'demo'),
    },
  ],
})

/** Audience, makers, adaptations, publication facts and tags. */
export const buildMangaInfoGroups = (
  page: MangaPage,
  locale?: Locale
): InfoGroup[] =>
  pruneGroups([
    buildAudience(page, locale),
    buildMadeByGroup(page, locale),
    buildAdaptedGroup(page),
    buildDetails(page, locale),
    buildTags(page),
  ])
