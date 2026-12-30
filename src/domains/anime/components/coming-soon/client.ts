/**
 * Writes release dates in the viewer's zone and keeps their countdowns.
 *
 * @module domains/anime/components/coming-soon/client
 */
import { pageLocale } from '@shared/i18n/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { countdownLabel } from '@anime/utils/calendar-time'
import {
  type EpisodeRelease,
  comingSoonLabel,
} from '@anime/utils/episode-release'

const WEEK_MS = 7 * 86_400_000

/** Rewrites every date and countdown on the page. */
export const paintComingSoon = (now = Date.now()): void => {
  const timeZone = viewerZone()
  for (const time of document.querySelectorAll<HTMLElement>(
    'time[data-release]'
  )) {
    const release = JSON.parse(time.dataset.release ?? 'null')
    const { date } = comingSoonLabel(release as EpisodeRelease | null, {
      timeZone,
      now,
      locale: pageLocale(),
    })
    if (date) time.textContent = date
  }
  for (const node of document.querySelectorAll<HTMLElement>(
    '[data-release-countdown]'
  )) {
    const left = Date.parse(node.dataset.releaseCountdown ?? '') - now
    node.hidden = !(left > 0 && left < WEEK_MS)
    node.textContent = node.hidden ? '' : countdownLabel(left)
  }
}

/** @returns The disposer of the minute timer */
export const initComingSoon = (): (() => void) => {
  paintComingSoon()
  const timer = setInterval(() => paintComingSoon(), 60_000)
  return () => clearInterval(timer)
}
