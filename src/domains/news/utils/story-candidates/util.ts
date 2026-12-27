/**
 * Which candidate a story is about. The medium of the news decides, or it does
 * not matter because all of them are one franchise. Pure.
 *
 * @module domains/news/utils/story-candidates/util
 */
import type { ReportedFacts } from '@news/utils/story-input'
import { byCodeUnit } from '@utils/code-unit-order'
import type { Candidate, CandidateRef, Choice, Kinship } from './types'

const ANIME_NEWS = [
  'new-anime',
  'new-season',
  'film',
  'premiere',
  'stream',
  'trailer',
  'music',
  'cast',
  'staff',
]
const NOVEL = /novel/i
const REF = /^(anime|manga):(\d{1,10})$/

/** The largest integer the column holds. */
const MAX_ID = 2 ** 31 - 1

const keyOf = ({ type, id }: CandidateRef) => `${type}:${id}`

/**
 * The candidates of the signals. Those the source itself links are left out:
 * the scraper refused them for being of another season.
 */
export const candidateRefs = (signals: { facts: unknown }[]) => {
  const keys = signals.flatMap(({ facts }) => {
    const { candidates, malIds } = (facts ?? {}) as Record<string, unknown>
    const linked = Array.isArray(malIds) ? malIds : []
    return Array.isArray(candidates)
      ? candidates.filter((key) => !linked.includes(key))
      : []
  })
  return [...new Set(keys.map(String))].slice(0, 12).flatMap((key) => {
    const [, type, id] = REF.exec(key) ?? []
    return type && Number(id) <= MAX_ID
      ? [{ type, id: Number(id) } as CandidateRef]
      : []
  })
}

type News = Pick<ReportedFacts, 'events' | 'medium'>

/** What the news says its work is; `null` when it says nothing. */
const kindOf = ({ medium, events }: News) => {
  if (medium === 'manga' || medium === 'webtoon') {
    return ({ type, format }: Candidate) =>
      type === 'manga' && !NOVEL.test(format ?? '')
  }
  if (medium === 'novel' || medium === 'light novel') {
    return ({ type, format }: Candidate) =>
      type === 'manga' && NOVEL.test(format ?? '')
  }
  if (medium === 'film' || medium === 'movie' || events[0] === 'film') {
    return ({ type, format }: Candidate) =>
      type === 'anime' && format === 'Movie'
  }
  const isAnime =
    medium === 'anime' || medium === 'series' || ANIME_NEWS.includes(events[0])
  return isAnime ? ({ type }: Candidate) => type === 'anime' : null
}

const isOneFranchise = (pool: Candidate[], kin: Kinship[]) => {
  const reached = new Set([keyOf(pool[0])])
  for (let size = 0; size < reached.size; ) {
    size = reached.size
    for (const pair of kin) {
      const keys = pair.map(keyOf)
      if (keys.some((key) => reached.has(key))) {
        for (const key of keys) reached.add(key)
      }
    }
  }
  return pool.every((entry) => reached.has(keyOf(entry)))
}

/** The one still to come when the news is of an anime, else the first one. */
const bestOf = (pool: Candidate[], { events }: News): CandidateRef => {
  const isAnimeNews = ANIME_NEWS.includes(events[0])
  const rank = ({ type, isUpcoming, start }: Candidate) =>
    [
      (type === 'anime') === isAnimeNews ? 0 : 1,
      isAnimeNews && isUpcoming ? 0 : 1,
      start ?? '9999',
    ].join()
  const [{ type, id }] = pool.toSorted(
    (a, b) => byCodeUnit(rank(a), rank(b)) || a.id - b.id
  )
  return { type, id }
}

const named = ({ title, format, type, start }: Candidate) =>
  `${title} (${[format ?? type, start?.slice(0, 4)].filter(Boolean).join(', ')})`

export const chooseCandidate = (
  news: News,
  refs: CandidateRef[],
  found: Candidate[],
  kin: Kinship[]
): Choice => {
  if (refs.length === 0) return null
  const isKind = kindOf(news)
  const ofKind = isKind ? found.filter(isKind) : []
  const pool = ofKind.length > 0 ? ofKind : found
  // One we cannot show may be the right one.
  const hidden = refs.filter(
    (ref) =>
      !found.some((entry) => keyOf(entry) === keyOf(ref)) &&
      (ofKind.length === 0 || ref.type === ofKind[0].type)
  )
  const isAlone = ofKind.length === 1
  if (pool.length > 0 && !hidden.length) {
    if (isAlone || isOneFranchise(pool, kin)) {
      return { entry: bestOf(pool, news) }
    }
  }
  const names = pool.slice(0, 4).map(named)
  const missing = hidden.length
    ? [`${hidden.length} that our catalog does not show`]
    : []
  return {
    unclear: `It could be ${[...names, ...missing].join(', or ')}: the sources do not say which`,
  }
}
