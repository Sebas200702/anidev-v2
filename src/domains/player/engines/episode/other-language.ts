/**
 * Another language when no server of the wanted one plays.
 *
 * @module domains/player/engines/episode/other-language
 * @remarks
 * Failover walks the servers of one language, and many languages have a single
 * server: without this, that one going down ends the episode while a dozen
 * others work. Nothing is remembered: the next episode asks for the wanted
 * language again.
 */
import { clientText } from '@shared/i18n/translate/client'
import { readPrefs } from '@player/services/persistence'
import type { EpisodeContext } from './context'
import { dubLabel, episodeLanguageTag } from './language-choice'
import { chooseInitialLanguage, preferredLanguages } from './languages'
import { patchSession } from './session'
import type { EpisodePlaybackSource, PlaybackLanguageOption } from './types'

/** Each one may take as long as a slow server does to give up. */
const MAX_LANGUAGES = 4
/** Longest to wait for languages the server is still looking for. */
const WAIT_MS = 15_000
const WAIT_STEP_MS = 250
const NOTICE_MS = 8000

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

/** Marks every server of the option in use as tried and failed. */
const markDead = (ctx: EpisodeContext) => {
  ctx.deadSources = new Set([
    ...(ctx.deadSources ?? []),
    ...(ctx.option?.sources ?? []),
  ])
}

/** Whether some server of the option has not failed yet. */
export const isOptionAlive = (
  ctx: Pick<EpisodeContext, 'deadSources'>,
  option: PlaybackLanguageOption
): boolean => option.sources.some((id) => !ctx.deadSources?.has(id))

/** The best option left, by the same ranking that chose the first one. */
const nextOption = (ctx: EpisodeContext) => {
  const { preferred, fallback, audio } = readPrefs().language
  const own = ctx.option?.language
  return chooseInitialLanguage(
    (ctx.data?.languages ?? []).filter((option) => isOptionAlive(ctx, option)),
    [
      ...(own ? [own] : []),
      ...preferredLanguages([episodeLanguageTag(preferred), fallback]),
    ],
    audio
  )
}

/** The next option, waiting for the ones still being looked for. */
const awaitNextOption = async (ctx: EpisodeContext, signal: AbortSignal) => {
  const until = Date.now() + WAIT_MS
  for (;;) {
    const option = nextOption(ctx)
    if (option || !ctx.isPlaybackPending || Date.now() > until) return option
    await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS))
    signal.throwIfAborted()
  }
}

const announce = (
  wanted: PlaybackLanguageOption,
  playing: PlaybackLanguageOption
) => {
  const notice = clientText('{wanted} is not answering. Playing {playing}', {
    wanted: dubLabel(wanted),
    playing: dubLabel(playing),
  })
  patchSession({ notice })
  setTimeout(() => patchSession({ notice: undefined }), NOTICE_MS)
}

/**
 * Opens the best language that still has a server, at the same position.
 *
 * @param error - Why the wanted one failed; thrown again when nothing plays
 */
export const openOtherLanguage = async (
  ctx: EpisodeContext,
  position: number,
  error: unknown
): Promise<EpisodePlaybackSource> => {
  const { signal } = ctx.controller
  const wanted = ctx.option
  if (!wanted) throw error
  for (let tried = 0; tried < MAX_LANGUAGES; tried++) {
    markDead(ctx)
    // Offline every server fails: that says nothing about them.
    if (globalThis.navigator?.onLine === false) break
    const option = await awaitNextOption(ctx, signal)
    if (!option) break
    ctx.option = option
    ctx.failover.reset()
    try {
      const source = await ctx.failover.open(position)
      announce(wanted, option)
      return source
    } catch (error_) {
      if (isAbort(error_)) throw error_
    }
  }
  ctx.option = wanted
  ctx.failover.reset()
  throw error
}
