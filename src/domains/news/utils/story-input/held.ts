/**
 * The facts against our catalog. An entry still to end confirms what it holds;
 * a finished one, or one of another season, shows it to be old.
 *
 * @module domains/news/utils/story-input/held
 */
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { saysAsMuch } from './dates'
import { creditKey, roleGroup } from './keys'
import { fold, nameKey } from './clashes'
import type { CatalogContext, Claim, ReportedFacts } from './types'

const seasonIn = (title: string) => seasonsIn(title)[0]?.season ?? null

/** Is the linked entry the season the news is about? */
export const isEntryOfNews = (
  { holds }: CatalogContext,
  season: string | null
): boolean =>
  holds.status !== 'finished' &&
  (!season || holds.titles.some((title) => seasonIn(title) === season))

/**
 * May the lists of the entry stand beside the news? A finished season may, when
 * the news is about it; the one before an announced season never.
 */
export const isSeasonOfNews = (
  { holds }: CatalogContext,
  {
    season,
    events,
    relation,
  }: {
    season?: string | null
    events: readonly string[]
    relation: string | null
  }
): boolean => {
  if (season) {
    const own = holds.titles.flatMap((title) => seasonIn(title) ?? [])
    return own.length ? own.includes(season) : season === '1'
  }
  const isNext = events.includes('new-season') || relation !== null
  return !isNext || holds.status === 'upcoming'
}

const upcomingOf = (context: CatalogContext, season: string | null) =>
  context.announced && (!season || seasonIn(context.announced.title) === season)
    ? context.announced
    : null

const holdsClaim = (
  context: CatalogContext,
  claim: Claim,
  season: string | null
): boolean => {
  const { holds, staff, studios } = context
  if (claim.kind === 'cast') {
    return holds.cast.some((text) => creditKey(text) === creditKey(claim.text))
  }
  if (claim.kind === 'staff') {
    return staff.some(
      ({ role, name }) =>
        creditKey(`${role}: ${name}`) === creditKey(claim.text)
    )
  }
  if (claim.kind === 'studio') {
    return studios.some((studio) => nameKey(studio) === nameKey(claim.text))
  }
  if (claim.kind === 'trailer') return holds.trailerId === claim.text
  if (claim.kind === 'song') {
    const { song, artist, slot } = claim.song
    return holds.songs.some(
      (own) =>
        song !== '' &&
        fold(own.song) === fold(song) &&
        nameKey(own.artist) === nameKey(artist) &&
        own.slot === slot
    )
  }
  if (claim.kind === 'date') {
    const start = upcomingOf(context, season)?.from
    return (
      roleGroup(claim.date.role) === 'premiere' &&
      !!start &&
      saysAsMuch(start, claim.date.value)
    )
  }
  return false
}

export const againstCatalog = (
  facts: ReportedFacts,
  context: CatalogContext | null
): Claim[] => {
  if (!context) return facts.claims
  const isOfNews = isEntryOfNews(context, facts.season)
  return facts.claims.map((claim) => {
    if (!holdsClaim(context, claim, facts.season)) return claim
    // A held date is that of the season still to come.
    const isCurrent = isOfNews || claim.kind === 'date'
    return claim.novelty === 'new' && isCurrent
      ? { ...claim, isHeld: true }
      : { ...claim, novelty: 'background' }
  })
}

/** Does the catalog hold the announced work itself? */
export const holdsEvent = (
  { events, season, relation, eventName }: ReportedFacts,
  context: CatalogContext | null
): boolean => {
  if (!context) return false
  const { holds, format } = context
  const isUpcoming = holds.status === 'upcoming'
  const isMovie = format === 'Movie'
  if (events[0] === 'new-season') {
    return season !== null && upcomingOf(context, season) !== null
  }
  if (events[0] === 'new-title') {
    return (
      isUpcoming &&
      eventName !== null &&
      holds.titles.some((title) => fold(title) === fold(eventName))
    )
  }
  if (relation) return false
  if (events[0] === 'film') return isUpcoming && isMovie
  const isFirst = holds.titles.every((title) => seasonIn(title) === null)
  return events[0] === 'new-anime' && isUpcoming && !isMovie && isFirst
}
