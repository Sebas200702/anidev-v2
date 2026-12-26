/**
 * Release rule of an episode, shared by the server and the browser.
 *
 * @module domains/anime/utils/episode-release/util
 * @remarks
 * The result never depends on the current time, so it can be cached: only
 * {@link isReleased} compares with `now`. Undated episodes count from the
 * nearest dated episode below them, which stays the same when a newer date
 * passes, so a cached context cannot unlock anything early.
 */
import {
  addDays,
  broadcastInstant,
  isCalendarDate,
  parseBroadcastTime,
} from '@anime/utils/calendar-time'
import { toWeekday } from '@anime/utils/jst'
import { premierePrecision } from '@utils/premiere-date'
import type {
  DatedEpisode,
  EpisodeAirDate,
  EpisodeRelease,
  EpisodeReleaseFacts,
} from './types'

/** A finished anime dated this long after its end has a wrong date. */
const WRONG_DATE_DAYS = 60

const releaseOn = (
  date: string,
  facts: EpisodeReleaseFacts,
  isEstimated = false,
  isDayKnown = true
): EpisodeRelease => {
  const minutes = parseBroadcastTime(facts.broadcastTime) ?? 0
  const airsAt = new Date(broadcastInstant(date, minutes)).toISOString()
  return { airsAt, isEstimated, isDayKnown }
}

const premiere = (facts: EpisodeReleaseFacts): EpisodeRelease => {
  if (!facts.airedFrom) {
    return { airsAt: null, isEstimated: false, isDayKnown: false }
  }
  const isDayKnown = premierePrecision(facts) === 'day'
  return releaseOn(facts.airedFrom, facts, false, isDayKnown)
}

/** Weekly slot after the closest dated episode, never past a higher date. */
const estimate = (
  facts: EpisodeReleaseFacts,
  dated: readonly DatedEpisode[],
  number: number
): EpisodeRelease | null => {
  const sorted = [...dated].sort((a, b) => a.number - b.number)
  const before = sorted.findLast((other) => other.number < number)
  const after = sorted.find((other) => other.number > number)
  const from = before?.aired ?? facts.airedFrom
  if (!from) return null
  const date = addDays(from, 7 * (number - (before?.number ?? 1)))
  return releaseOn(
    after && after.aired < date ? after.aired : date,
    facts,
    true
  )
}

/**
 * @param facts - The anime's status, slot and premiere dates
 * @param dated - Episodes of that anime with their own date
 * @param episode - The episode asked about
 * @returns When it can be played, or `null` when nothing holds it back
 */
export const resolveEpisodeRelease = (
  facts: EpisodeReleaseFacts,
  dated: readonly DatedEpisode[],
  { number, aired }: EpisodeAirDate
): EpisodeRelease | null => {
  if (aired && isCalendarDate(aired)) {
    const isWrong =
      facts.status === 'Finished Airing' &&
      !!facts.airedTo &&
      aired > addDays(facts.airedTo, WRONG_DATE_DAYS)
    return isWrong ? null : releaseOn(aired, facts)
  }
  if (facts.status === 'Not yet aired') return premiere(facts)
  if (
    facts.status !== 'Currently Airing' ||
    toWeekday(facts.broadcastDay) === null
  ) {
    return null
  }
  return estimate(facts, dated.filter(hasDate), number)
}

const hasDate = ({ aired }: DatedEpisode): boolean => isCalendarDate(aired)

/** @returns Whether the episode can be played at `now` (epoch ms) */
export const isReleased = (
  release: EpisodeRelease | null,
  now: number
): boolean =>
  !release || (!!release.airsAt && Date.parse(release.airsAt) <= now)
