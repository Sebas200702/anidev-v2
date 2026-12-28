/**
 * The information card of an anime.
 *
 * @module domains/anime/components/anime-info-aside/groups
 * @remarks Type, status and season are left to the hero's kicker.
 */
import { isKnownValue } from '@anime/components/anime-details/format'
import type { AnimeFullDetails } from '@anime/types'
import { formatFigure, pruneGroups } from '@components/info-card/helpers'
import type { InfoFact, InfoGroup } from '@components/info-card/types'
import { buildInfoRows, getTagLinks } from './helpers'
import { buildMadeByGroup } from './made-by'
import { buildSourceGroup } from './source'

/** Options of {@link buildAnimeInfoGroups}. */
export interface AnimeInfoOptions {
  /** Manga page of the work this anime adapts. */
  sourceMangaHref?: string
}

const DETAIL_ROWS = new Set(['Episodes', 'Aired', 'Rating', 'Source'])

const buildAudience = (full: AnimeFullDetails): InfoGroup => ({
  title: 'Audience',
  blocks: [
    {
      kind: 'figure',
      value: formatFigure(full.members),
      caption: 'members have it on a list',
    },
    {
      kind: 'stats',
      stats: [
        { label: 'Score votes', value: formatFigure(full.scoredBy) },
        {
          label: 'Popularity',
          value: full.popularityRank
            ? `#${formatFigure(full.popularityRank)}`
            : '',
        },
        { label: 'Favorites', value: formatFigure(full.favorites) },
      ],
    },
  ],
})

const buildTitles = ({ titles }: AnimeFullDetails): InfoFact[] => {
  const of = (kind: string) =>
    [
      ...new Set(
        titles.filter(({ type }) => type === kind).map(({ title }) => title)
      ),
    ]
      .filter(isKnownValue)
      .join(' / ')
  return [
    { label: 'English', value: of('english') },
    { label: 'Japanese', value: of('japanese'), lang: 'ja' },
    { label: 'Also known as', value: of('synonym') },
  ]
}

const buildTags = (full: AnimeFullDetails): InfoGroup => ({
  blocks: [
    {
      kind: 'words',
      label: 'Genres',
      words: getTagLinks(full.genres, 'genre'),
    },
    {
      kind: 'words',
      label: 'Themes',
      words: getTagLinks(full.themes, 'genre'),
    },
    {
      kind: 'words',
      label: 'Demographic',
      words: getTagLinks(full.demographics, 'demo'),
    },
  ],
})

/** Audience, source, details, companies and tags, known ones only. */
export const buildAnimeInfoGroups = (
  full: AnimeFullDetails,
  { sourceMangaHref }: AnimeInfoOptions = {}
): InfoGroup[] => {
  const rows = buildInfoRows(full).filter(
    ({ label }) =>
      DETAIL_ROWS.has(label) && !(label === 'Source' && sourceMangaHref)
  )
  return pruneGroups([
    buildAudience(full),
    buildSourceGroup(full, sourceMangaHref),
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: [
            ...rows.map(({ label, value }) => ({ label, value })),
            ...buildTitles(full),
          ],
        },
      ],
    },
    buildMadeByGroup(full),
    buildTags(full),
  ])
}
