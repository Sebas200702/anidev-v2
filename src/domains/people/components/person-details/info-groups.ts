/**
 * The information card of a staff member or voice actor.
 *
 * @module domains/people/components/person-details/info-groups
 * @remarks Role and credit counts are left to the hero and the tabs; the songs,
 * which neither says, are a detail.
 */
import { formatFigure, pruneGroups } from '@components/info-card/helpers'
import type { InfoGroup, InfoItem } from '@components/info-card/types'
import { buildLinksGroup } from '@people/components/entity-links'
import type { PersonProfile, PersonStats } from '@people/types'
import { buildCatalogHref } from '@utils/entity-route'
import { getPersonAbout, getPersonInfoRows } from './facts'

const KNOWN_SHOWN = 3
const COUNT_ROWS = new Set(['Roles', 'Credits', 'Manga credits'])

const knownFor = ({ notableWorks }: PersonProfile): InfoItem[] =>
  notableWorks.cards.slice(0, KNOWN_SHOWN).map((work) => ({
    title: work.title,
    meta: work.positions.join(', '),
    href: buildCatalogHref(work.medium, work.malId, work.title),
    imageUrl: work.imageUrl,
  }))

/** Audience, known works, details, languages and links. */
export const buildPersonInfoGroups = (
  profile: PersonProfile,
  stats: PersonStats | null,
  languages: { name: string; href: string }[] = []
): InfoGroup[] => {
  const { facts } = getPersonAbout(profile)
  const rows = getPersonInfoRows(profile, facts, stats)
  return pruneGroups([
    {
      title: 'Audience',
      blocks: [
        {
          kind: 'figure',
          value: formatFigure(profile.favorites),
          caption: 'favorites on MyAnimeList',
        },
      ],
    },
    {
      title: 'Known for',
      blocks: [{ kind: 'cards', cards: knownFor(profile) }],
    },
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: rows.filter(({ label }) => !COUNT_ROWS.has(label)),
        },
      ],
    },
    { title: 'Languages', blocks: [{ kind: 'words', words: languages }] },
    buildLinksGroup(profile.links),
  ])
}
