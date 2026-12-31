/**
 * What kind of entry the news speaks of.
 *
 * @module domains/news/utils/story-candidates/kind
 */
import type { News } from './decide'
import type { Candidate } from './types'

const ANIME_NEWS = [
  'new-anime',
  'new-season',
  'film',
  'new-episode',
  'premiere',
  'stream',
  'trailer',
  'music',
  'cast',
  'staff',
]
const NOVEL = /novel/i
/** Only an anime has seasons, casts and trailers. */
export const isOfAnime = ({ events, season }: News) =>
  !!season || ANIME_NEWS.includes(events[0])

/** What the news says its work is; `null` when it says nothing. */
export const kindOf = (news: News) => {
  const { medium } = news
  if (medium === 'manga' || medium === 'webtoon') {
    return ({ type, format }: Candidate) =>
      type === 'manga' && !NOVEL.test(format ?? '')
  }
  if (medium === 'novel' || medium === 'light novel') {
    return ({ type, format }: Candidate) =>
      type === 'manga' && NOVEL.test(format ?? '')
  }
  if (medium === 'film' || medium === 'movie' || news.events[0] === 'film') {
    return ({ type, format }: Candidate) =>
      type === 'anime' && format === 'Movie'
  }
  const isAnime = medium === 'anime' || medium === 'series' || isOfAnime(news)
  return isAnime ? ({ type }: Candidate) => type === 'anime' : null
}
