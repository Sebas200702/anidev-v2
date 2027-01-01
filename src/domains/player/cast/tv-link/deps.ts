/**
 * What the TV screen reads from this page.
 *
 * @module domains/player/cast/tv-link/deps
 */
import { dispatch } from '@player/commands/dispatch'
import type { CastSettings } from '@player/cast/engine/settings'
import { languageKey } from '@player/engines/episode/languages/kinds'
import { episodeSessionStore } from '@player/engines/episode/session'
import { playerStore } from '@player/stores/use-player-store/store'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'
import type { TvLinkDeps } from './types'

/** The page's accent, painted to read it as sRGB whatever its CSS syntax. */
const accent = () => {
  const context = document.createElement('canvas').getContext('2d')
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-brand-300')
    .trim()
  if (!context || !value) return undefined
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

const chips = () => {
  const session = episodeSessionStore.getState()
  const audio = session.languages.find(
    (option) => languageKey(option) === session.selectedKey
  )?.label
  const subtitles = session.isSubtitleOff ? null : session.subtitleLanguage
  return [
    audio,
    subtitles ? `Subs ${subtitles.toUpperCase()}` : 'Subs off',
    session.quality === 'auto' ? 'Auto quality' : `${session.quality}p`,
  ].filter((chip): chip is string => Boolean(chip))
}

const next = () => {
  const item = getQueueNeighbours(playerStore.getState().queue).next
  if (item?.kind !== 'episode') return undefined
  return {
    number: item.payload.number,
    title: item.title,
    artworkUrl: item.artworkUrl,
  }
}

export const pageTvDeps = (settings: CastSettings): TvLinkDeps => ({
  context: () => ({ chips: chips(), next: next() }),
  style: () => settings.getStyle(),
  accent,
  playNext: () => dispatch({ type: 'next', reason: 'user' }),
})
