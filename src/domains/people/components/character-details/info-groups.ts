/**
 * The information card of a character.
 *
 * @module domains/people/components/character-details/info-groups
 * @remarks Role, favorites and the work counts are left to the hero.
 */
import { localizeFactWords } from '@people/utils/fact-values'
import { pruneGroups, toWords } from '@components/info-card/helpers'
import type { InfoGroup, InfoItem } from '@components/info-card/types'
import { buildLinksGroup } from '@people/components/entity-links'
import type { CharacterProfile } from '@people/types'
import type { CharacterSections } from '@people/utils/load-character-sections'
import { buildCatalogHref } from '@utils/entity-route'
import { getCharacterProfile } from './facts'
import { getCharacterInfoRows } from './helpers'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

type Sections = Pick<CharacterSections, 'role' | 'counts' | 'appearances'>

/** Rows the hero, the origin and the word lists say instead. */
const ELSEWHERE = new Set([
  'Role',
  'Favorites',
  'Anime',
  'Manga',
  'First appearance',
  'Creator',
])
/** Rows drawn as words, with the fact kind that lists them one by one. */
const LISTS = [
  ['Occupation', 'occupation'],
  ['Affiliation', 'affiliation'],
  ['Also known as', 'alias'],
] as const

/** The first work and the creator: a card when the work is a known one. */
const originCards = (
  value: (label: string) => string,
  { appearances }: Sections,
  locale?: Locale
): InfoItem[] => {
  const t = translator(locale)
  const first = value('First appearance')
  const work = appearances.find(
    ({ title }) => title.toLowerCase() === first.toLowerCase()
  )
  const creator = value('Creator')
  return [
    ...(first
      ? [
          {
            title: first,
            meta: t('First appearance'),
            imageUrl: work?.imageUrl,
            href: work && buildCatalogHref(work.medium, work.malId, work.title),
          },
        ]
      : []),
    ...(creator ? [{ title: creator, meta: t('Creator') }] : []),
  ]
}

/** Origin, details, word lists, dub languages and links. */
export const buildCharacterInfoGroups = (
  profile: CharacterProfile,
  sections: Sections,
  languages: { name: string; href: string }[] = [],
  locale?: Locale
): InfoGroup[] => {
  const { facts } = getCharacterProfile(profile, locale)
  const rows = getCharacterInfoRows(
    profile,
    facts,
    sections.role,
    sections.counts,
    locale
  )
  const value = (wanted: string) =>
    rows.find(({ label }) => label === wanted)?.value ?? ''
  const listed = new Set<string>(LISTS.map(([label]) => label))
  return pruneGroups([
    {
      title: 'Origin',
      blocks: [{ kind: 'cards', cards: originCards(value, sections, locale) }],
    },
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: rows.filter(
            ({ label }) => !ELSEWHERE.has(label) && !listed.has(label)
          ),
        },
      ],
    },
    {
      blocks: LISTS.map(([label, kind]) => ({
        kind: 'words' as const,
        label,
        words: toWords(
          (kind === 'occupation'
            ? localizeFactWords(locale, profile.facts[kind])
            : profile.facts[kind]) ?? value(label).split(', ')
        ),
      })),
    },
    { title: 'Dubbed in', blocks: [{ kind: 'words', words: languages }] },
    buildLinksGroup(profile.links, locale),
  ])
}
