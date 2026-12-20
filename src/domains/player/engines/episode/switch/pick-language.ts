/**
 * Language pick (SUB, DUB, audio track): a cheap relabel when the playing
 * source already serves it, a source switch otherwise.
 *
 * @module domains/player/engines/episode/switch/pick-language
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { activeSubtitleLabel } from '@player/engines/episode/finish-open'
import { languageKey } from '@player/engines/episode/languages'
import { writeLanguagePref } from '@player/engines/episode/language-pref'
import {
  publishSelection,
  subtitlesOf,
} from '@player/engines/episode/selection'
import { patchSession } from '@player/engines/episode/session'
import { syncSubtitleTracks } from '@player/engines/episode/video'
import type { SourceSwitcher } from './switch-source'

/** Remembers the chosen language (and subtitle state) for this anime. */
export const rememberLanguage = (ctx: EpisodeContext): void => {
  if (!ctx.item || !ctx.option) return
  writeLanguagePref(ctx.item.payload.malId, {
    key: languageKey(ctx.option),
    isSubtitleOff: ctx.isSubtitleOff === true,
  })
}

/**
 * Selects the option `key`; switches the source only when it must.
 *
 * @param isAuto - The player moves by itself: nothing is remembered per anime
 */
export const pickLanguage = (
  ctx: EpisodeContext,
  key: string,
  switchSource: SourceSwitcher,
  isAuto = false
): void => {
  const option = ctx.data?.languages.find((o) => languageKey(o) === key)
  if (!option) return
  const playingId = ctx.playing?.id
  const previous = { option: ctx.option, isOff: ctx.isSubtitleOff }
  const remember = () => {
    if (!isAuto) rememberLanguage(ctx)
  }
  const choose = () => {
    ctx.option = option
    ctx.isSubtitleOff = false
    remember()
    ctx.failover.reset()
    patchSession({ selectedKey: key })
  }
  // While a switch is opening, the playing source is about to change: only a
  // new switch makes this pick the last word of the burst.
  if (
    switchSource.isPending() ||
    playingId === undefined ||
    !option.sources.includes(playingId)
  )
    return void switchSource({
      label: option.kind.toUpperCase(),
      apply: choose,
      undo() {
        ctx.option = previous.option
        ctx.isSubtitleOff = previous.isOff
        remember()
      },
    })
  choose()
  ctx.failover.select(playingId)
  publishSelection(ctx)
  syncSubtitleTracks(
    ctx.video,
    subtitlesOf(ctx),
    activeSubtitleLabel(ctx),
    ctx.createTrack
  )
  ctx.watchCues?.()
}
