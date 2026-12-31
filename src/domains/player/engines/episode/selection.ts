/**
 * Language, subtitle and server selection of the loaded episode.
 *
 * @module domains/player/engines/episode/selection
 */
import { clientText } from '@shared/i18n/translate/client'
import { getLanguageLabel } from '@streaming/languages'
import { readPrefs } from '@player/services/persistence'
import { preferServer, readTitlePref } from './title-pref'
import { type EpisodeContext, allSources } from './context'
import { episodeLanguageTag } from './language-choice'
import { readLanguagePref, resolvePreferredOption } from './language-pref'
import {
  chooseInitialLanguage,
  languageKey,
  preferredLanguages,
  resolveOptionSources,
  serverChoices,
  toPlayerSubtitles,
} from './languages'
import { cutOf, fitsRoom, isOptionOn, optionForRoom } from './room-version'
import { patchSession } from './session'
import type { EpisodePlaybackSource, EpisodeSubtitle } from './types'

/** Candidate sources of the chosen option, in fallback order. */
export const candidatesOf = (ctx: EpisodeContext): EpisodePlaybackSource[] => [
  ...preferServer(
    resolveOptionSources(ctx.option, allSources(ctx)),
    ctx.titleServer
  ).filter(({ id }) => fitsRoom(ctx, id)),
]

/** Servers offered by hand: the option's, plus its built-in/soft sibling. */
export const serversOf = (ctx: EpisodeContext) =>
  serverChoices(ctx.option, ctx.data?.languages ?? [], allSources(ctx))

/** Chooses the option the viewer starts on (never changed automatically). */
export const chooseOption = (ctx: EpisodeContext): void => {
  if (!ctx.data || ctx.option) return
  if (ctx.item) ctx.titleServer = readTitlePref(ctx.item.payload.malId).server
  const pref = ctx.item ? readLanguagePref(ctx.item.payload.malId) : undefined
  const saved = resolvePreferredOption(ctx.data.languages, pref)
  ctx.isSubtitleOff = saved ? pref?.isSubtitleOff : false
  const { preferred, fallback, audio } = readPrefs().language
  const own = episodeLanguageTag(preferred)
  const chosen =
    saved ??
    chooseInitialLanguage(
      ctx.data.languages,
      preferredLanguages([own, fallback]),
      audio
    )
  ctx.option = optionForRoom(ctx, chosen) ?? chosen
  if (ctx.option !== chosen) ctx.isSubtitleOff = false
}

/** Soft subtitles of the chosen option; hardsub and dub get none. */
export const subtitlesOf = (ctx: EpisodeContext): EpisodeSubtitle[] => {
  if (ctx.option?.kind !== 'sub' || !ctx.data) return []
  const language = ctx.isSubtitleOff ? undefined : ctx.option.language
  return toPlayerSubtitles(ctx.data.subtitles, language, ctx.playing?.provider)
}

/** Writes languages, servers and subtitles into the session. */
export const publishSelection = (ctx: EpisodeContext): void => {
  const subtitles = subtitlesOf(ctx)
  const languages = ctx.data?.languages ?? []
  patchSession({
    languages,
    offKeys: languages
      .filter((option) => !isOptionOn(ctx, option))
      .map(languageKey),
    cut: cutOf(ctx),
    selectedKey: ctx.option ? languageKey(ctx.option) : null,
    servers: serversOf(ctx).map(({ source, option }, index) => ({
      id: source.id,
      name:
        source.serverName ??
        clientText('Server {number}', { number: index + 1 }),
      isBuiltIn: option.kind === 'hardsub',
      isOff: !fitsRoom(ctx, source.id),
    })),
    activeServerId: ctx.playing?.id ?? null,
    subtitles,
    isSubtitleOff: ctx.isSubtitleOff === true,
    originalLabel: getLanguageLabel(
      ctx.data?.sources.sub[0]?.audioLanguage ?? 'ja'
    ),
    subtitleLanguage: subtitles.find((track) => track.default)?.srcLang ?? null,
  })
}
