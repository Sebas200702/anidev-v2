/**
 * Language pick (SUB, DUB, audio track): a cheap relabel when the playing
 * source already serves it, a source switch otherwise.
 *
 * @module domains/player/engines/episode/switch/pick-language
 */
import type { EpisodeContext } from '../context'
import { activeSubtitleLabel } from '../finish-open'
import { languageKey } from '../languages'
import { writeLanguagePref } from '../language-pref'
import { publishSelection, subtitlesOf } from '../selection'
import { patchSession } from '../session'
import { syncSubtitleTracks } from '../video'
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
  if (playingId === undefined || !option.sources.includes(playingId))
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
