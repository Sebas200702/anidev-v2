/**
 * What settles which candidate the news means: its season, then its very name.
 *
 * @module domains/news/utils/story-candidates/decide
 */
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import type { ReportedFacts } from '@news/utils/story-input'
import { fold } from '@news/utils/story-input/clashes'
import { byCodeUnit } from '@utils/code-unit-order'
import type { Candidate } from './types'

export type News = Pick<ReportedFacts, 'events' | 'medium'> &
  Partial<Pick<ReportedFacts, 'season' | 'work' | 'aliases' | 'nativeTitle'>>

const bare = (text: string) =>
  fold(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

const titlesOf = ({ title, titles = [] }: Candidate) => [title, ...titles]

const namesOf = ({ work, aliases = [], nativeTitle }: News) =>
  [work, nativeTitle, ...aliases].flatMap((name) =>
    name && bare(name) ? [bare(name)] : []
  )

/** The number or "final" some title of it gives. */
const seasonIn = (entry: Candidate) =>
  titlesOf(entry).flatMap((title) => seasonsIn(title))[0]?.season ?? null

/**
 * The entry of the season the news gives: the one that says so, or the last of
 * its series when there are exactly that many of them.
 */
export const ofSeason = (pool: Candidate[], news: News): Candidate | null => {
  const { season } = news
  if (!season) return null
  const names = namesOf(news)
  const family = pool.filter(
    (entry) =>
      entry.type === 'anime' &&
      titlesOf(entry).some((title) =>
        names.some((name) => `${bare(title)} `.startsWith(`${name} `))
      )
  )
  const said = family.filter((entry) => seasonIn(entry) === season)
  if (said.length === 1) return said[0]
  if (said.length > 1 || season === 'final') return null
  const series = family
    .filter(({ format, start }) => format === 'TV' && start)
    .toSorted((a, b) => byCodeUnit(a.start ?? '', b.start ?? ''))
  const last = series.at(-1)
  const isWhole =
    series.length === Number(season) &&
    series.every((entry, index) => {
      const stated = seasonIn(entry)
      return stated === null || stated === String(index + 1)
    })
  return isWhole && last ? last : null
}

/** The only one that has the very name of the work. */
export const ofName = (pool: Candidate[], news: News): Candidate | null => {
  const names = namesOf(news)
  const same = pool.filter((entry) =>
    titlesOf(entry).some((title) => names.includes(bare(title)))
  )
  return same.length === 1 ? same[0] : null
}
