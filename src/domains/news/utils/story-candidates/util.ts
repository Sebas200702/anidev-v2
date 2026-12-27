/**
 * Which candidate a story is about. The medium and the season of the news
 * decide, or it does not matter because all of them are one franchise. Pure.
 *
 * @module domains/news/utils/story-candidates/util
 */
import { isUsableLink } from '@news/utils/news-links'
import { byCodeUnit } from '@utils/code-unit-order'
import { type News, ofName, ofSeason } from './decide'
import { isOfAnime, kindOf } from './kind'
import type { Candidate, CandidateRef, Choice, Kinship } from './types'

const REF = /^(anime|manga):(\d{1,10})$/

/** The largest integer the column holds. */
const MAX_ID = 2 ** 31 - 1

const keyOf = ({ type, id }: CandidateRef) => `${type}:${id}`

/**
 * The candidates of the signals. Those the source itself links are left out:
 * the scraper refused them for being of another season. A link too weak to use,
 * as that of a title of one word, is one more candidate.
 */
export const candidateRefs = (
  signals: { facts: unknown }[],
  links: { type: string; id: number; confidence: number }[] = []
) => {
  const keys = signals.flatMap(({ facts }) => {
    const { candidates, malIds } = (facts ?? {}) as Record<string, unknown>
    const linked = Array.isArray(malIds) ? malIds : []
    return Array.isArray(candidates)
      ? candidates.filter((key) => !linked.includes(key))
      : []
  })
  const weak = links
    .filter((link) => !isUsableLink(link))
    .map(({ type, id }) => `${type}:${id}`)
  return [...new Set([...weak, ...keys.map(String)])]
    .slice(0, 12)
    .flatMap((key) => {
      const [, type, id] = REF.exec(key) ?? []
      return type && Number(id) <= MAX_ID
        ? [{ type, id: Number(id) } as CandidateRef]
        : []
    })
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
const bestOf = (pool: Candidate[], news: News): CandidateRef => {
  const { season } = news
  const isAnimeNews = isOfAnime(news)
  const isLater = !!season && season !== '1'
  const rank = ({ type, isUpcoming, start }: Candidate) =>
    [
      (type === 'anime') === isAnimeNews ? 0 : 1,
      isAnimeNews && isUpcoming ? 0 : 1,
      // Of a later season, the closest entry is the last one.
      isLater ? 9999 - Number(start?.slice(0, 4) ?? 0) : (start ?? '9999'),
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
  // A season is one entry, whatever else has the same name.
  const exact = ofSeason(pool, news)
  if (exact) return { entry: { type: exact.type, id: exact.id } }
  const isAlone = ofKind.length === 1
  if (pool.length > 0 && !hidden.length) {
    if (isAlone || isOneFranchise(pool, kin)) {
      return { entry: bestOf(pool, news) }
    }
    const same = isKind && !news.season ? ofName(ofKind, news) : null
    if (same) return { entry: { type: same.type, id: same.id } }
  }
  const names = pool.slice(0, 4).map(named)
  const missing = hidden.length
    ? [`${hidden.length} that our catalog does not show`]
    : []
  return {
    unclear: `It could be ${[...names, ...missing].join(', or ')}: the sources do not say which`,
  }
}
