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
  const minutes = parseBroadcastTime(facts.broadcastTime)
  const instant = broadcastInstant(date, minutes ?? 0)
  const airsAt = new Date(instant).toISOString()
  return { airsAt, isEstimated, isDayKnown, isTimeKnown: minutes !== null }
}

const UNDATED: EpisodeRelease = {
  airsAt: null,
  isEstimated: false,
  isDayKnown: false,
  isTimeKnown: false,
}

/** A later episode needs a confirmed premiere day and a weekly slot. */
const premiere = (
  facts: EpisodeReleaseFacts,
  number: number
): EpisodeRelease => {
  const { airedFrom } = facts
  if (!airedFrom) return UNDATED
  const isDayKnown = premierePrecision(facts) === 'day'
  if (number <= 1) return releaseOn(airedFrom, facts, false, isDayKnown)
  if (!isDayKnown || toWeekday(facts.broadcastDay) === null) return UNDATED
  return releaseOn(addDays(airedFrom, 7 * (number - 1)), facts, true)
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
 * Rows past the announced total have no slot to count from. A dated episode
 * above the total proves the total stale.
 */
const isPastTotal = (
  { episodes }: EpisodeReleaseFacts,
  dated: readonly DatedEpisode[],
  number: number
): boolean =>
  !!episodes &&
  number > episodes &&
  !dated.some((other) => other.number > episodes)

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
  const isUnplanned = isPastTotal(facts, dated, number)
  if (facts.status === 'Not yet aired') {
    return isUnplanned ? UNDATED : premiere(facts, number)
  }
  if (
    facts.status !== 'Currently Airing' ||
    toWeekday(facts.broadcastDay) === null
  ) {
    return null
  }
  if (isUnplanned) return UNDATED
  return estimate(facts, dated.filter(hasDate), number)
}

const hasDate = ({ aired }: DatedEpisode): boolean => isCalendarDate(aired)

/**
 * Episode 1 of an anime that has not started, from the anime record alone.
 *
 * @returns `null` for anything already airing or finished
 */
export const resolvePremiere = (
  facts: EpisodeReleaseFacts
): EpisodeRelease | null =>
  facts.status === 'Not yet aired' ? premiere(facts, 1) : null

/** @returns Whether the episode can be played at `now` (epoch ms) */
export const isReleased = (
  release: EpisodeRelease | null,
  now: number
): boolean =>
  !release ||
  (release.isDayKnown && !!release.airsAt && Date.parse(release.airsAt) <= now)
