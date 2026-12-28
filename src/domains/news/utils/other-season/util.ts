/**
 * A season and year the pages never give together: each number alone is there,
 * so no check of dates sees it. Pure.
 *
 * @module domains/news/utils/other-season/util
 */
const SEASON = /\b(spring|summer|fall|autumn|winter) (20\d\d)\b/gi
export const seasonsIn = (text: string) =>
  [...text.matchAll(SEASON)].map(([, season, year]) =>
    `${season} ${year}`.toLowerCase().replace('autumn', 'fall')
  )

/** `Fall 2025` where the pages say `Fall 2027`: each number alone is there. */
export const givesOtherSeason = (piece: string, sources: string[]) => {
  const given = new Set(sources.flatMap(seasonsIn))
  return seasonsIn(piece).some((season) => !given.has(season))
}

/** Verbs of one event each: a year of one says nothing of another. */
const DATED = [
  /\b(?:premier\w*|debut\w*|air(?:s|ed|ing)?|broadcast\w*)\b/i,
  /\bborn\b/i,
]
const YEAR = /\b(?:19|20)\d\d\b/g
const CLAUSE = /[,;]|\band\b/

/** The sentences of the sources that date this event. */
export const datesOfEvent = (piece: string, sources: string[]) =>
  DATED.filter((event) => event.test(piece)).flatMap((event) =>
    sources
      .flatMap((text) => text.split(/(?<=[.!?])\s+/))
      .filter((line) => event.test(line) && line.match(YEAR))
  )

/** `premieres in 2025` where every date the pages give it is 2027. */
export const givesOtherYear = (piece: string, sources: string[]) => {
  const given = new Set(
    datesOfEvent(piece, sources).flatMap((line) => line.match(YEAR) ?? [])
  )
  // Only the year told beside the event's own verb.
  const told = piece
    .split(CLAUSE)
    .filter((clause) => DATED.some((event) => event.test(clause)))
    .flatMap((clause) => clause.match(YEAR) ?? [])
  return given.size > 0 && told.some((year) => !given.has(year))
}

export const givesOtherDate = (piece: string, sources: string[]) =>
  givesOtherSeason(piece, sources) || givesOtherYear(piece, sources)
