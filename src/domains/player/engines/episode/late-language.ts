/**
 * Languages that arrive while playback is still resolving.
 *
 * @module domains/player/engines/episode/late-language
 * @remarks
 * The scraper answers before every provider settled, so the option chosen at
 * open can be worse than one a later poll brings. "Better" is the ranking of
 * {@link chooseInitialLanguage} (no second ranking). Near the start the player
 * moves by itself, keeping the position; later it only offers the move once.
 * A hand pick or a saved per-anime choice is never overridden.
 */
import { clientText } from '@shared/i18n/translate/client'
import { LATE_LANGUAGE_AUTO_SECONDS } from '@player/constants'
import { askChoice } from '@player/services/ask-choice'
import { readPrefs } from '@player/services/persistence'
import type { EpisodeContext } from './context'
import { dubLabel, episodeLanguageTag } from './language-choice'
import { readLanguagePref } from './language-pref'
import {
  chooseInitialLanguage,
  hasLanguage,
  languageKey,
  preferredLanguages,
  type PlaybackLanguageOption,
} from './languages'
import { isOptionAlive } from './other-language'
import { isOptionOn } from './room-version'
import { episodeSessionStore } from './session'

/** The option the viewer would start on now, when it beats the current one. */
const betterOption = (
  ctx: EpisodeContext
): PlaybackLanguageOption | undefined => {
  const { data, item, option } = ctx
  if (!data || !item || !option) return undefined
  if (readLanguagePref(item.payload.malId)) return undefined
  const { preferred, fallback, audio } = readPrefs().language
  const tags = preferredLanguages([episodeLanguageTag(preferred), fallback])
  const best = chooseInitialLanguage(
    data.languages.filter(
      (language) => isOptionOn(ctx, language) && isOptionAlive(ctx, language)
    ),
    tags,
    audio
  )
  if (!best || languageKey(best) === languageKey(option)) return undefined
  // Without a match the ranking falls back to "first option": not an upgrade.
  return tags.some((tag) => hasLanguage([best], tag)) ? best : undefined
}

const isStale = (ctx: EpisodeContext, signal: AbortSignal): boolean =>
  signal.aborted || ctx.controller.signal !== signal

/** Offers the move once; a dismissed chooser keeps the current option. */
const offer = async (
  ctx: EpisodeContext,
  signal: AbortSignal,
  best: PlaybackLanguageOption
): Promise<void> => {
  const current = ctx.option
  if (!current) return
  const currentKey = languageKey(current)
  const answer = await askChoice({
    title: clientText('A better language arrived'),
    description: clientText('Switch to it, or keep the one that is playing.'),
    choices: [current, best].map((option) => ({
      id: languageKey(option),
      label: dubLabel(option),
      isPrimary: languageKey(option) === languageKey(best),
    })),
  })
  if (answer === null || answer === currentKey) return
  // The viewer may have moved, switched by hand or left while it was open.
  if (isStale(ctx, signal) || ctx.isLanguageManual) return
  if (!ctx.option || languageKey(ctx.option) !== currentKey) return
  ctx.selectLanguage?.(answer)
}

/**
 * Judges a playback that arrived after the episode opened. Does nothing once
 * polling ended, after a hand pick, during a switch or for a stale episode.
 *
 * @param signal - Abort signal of the load that owns the poll
 */
export const handleLateLanguage = (
  ctx: EpisodeContext,
  signal: AbortSignal
): void => {
  if (!ctx.isPlaybackPending || !ctx.isTitleOpen || ctx.isLanguageManual) return
  if (isStale(ctx, signal)) return
  if (episodeSessionStore.getState().isSwitching) return
  const best = betterOption(ctx)
  if (!best) return
  const key = languageKey(best)
  if (ctx.lateLanguageKey === key) return
  const isNearStart =
    !ctx.isHeldForChoice && ctx.video.currentTime <= LATE_LANGUAGE_AUTO_SECONDS
  if (isNearStart && !ctx.hasOfferedLateLanguage) {
    ctx.lateLanguageKey = key
    ctx.autoSelectLanguage?.(key)
    return
  }
  if (ctx.hasOfferedLateLanguage) return
  ctx.hasOfferedLateLanguage = true
  ctx.lateLanguageKey = key
  void offer(ctx, signal, best)
}
