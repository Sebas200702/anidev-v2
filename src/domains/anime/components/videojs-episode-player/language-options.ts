/**
 * Language options of the player: initial choice and candidate resolution.
 *
 * @module anime/components/videojs-episode-player/language-options
 * @remarks
 * The server sends canonical `{ kind, language, label, sources }` options;
 * labels are never mapped on the client.
 */
import type { PlaybackLanguageOption } from '@anime/types/anime-episode.d-types'

import { languageKey, nextKindOptions, optionLabel } from './language-kinds'

export type { PlaybackLanguageOption }

export { languageKey, nextKindOptions, optionLabel }

const SPAIN_REGION = 'es'

const baseOf = (tag: string): string => tag.split('-')[0] ?? tag

const regionOf = (tag: string): string | undefined => tag.split('-')[1]

/** Codes tried, in order, for the base-language step of a preferred tag. */
const baseCandidates = (preferred: string): string[] => {
  const base = baseOf(preferred)
  if (base !== 'es') return [base]
  const region = regionOf(preferred)
  return region?.toLowerCase() === SPAIN_REGION
    ? ['es', 'es-419']
    : ['es-419', 'es']
}

const findForLanguage = (
  options: readonly PlaybackLanguageOption[],
  preferred: string
): PlaybackLanguageOption | undefined => {
  const wanted = preferred.toLowerCase()
  const exact = options.find(
    ({ language }) => language.toLowerCase() === wanted
  )
  if (exact) return exact
  for (const code of baseCandidates(wanted)) {
    const match = options.find(
      ({ language }) => language.toLowerCase() === code
    )
    if (match) return match
  }
  return options.find(
    ({ language }) => baseOf(language.toLowerCase()) === baseOf(wanted)
  )
}

/**
 * Picks the option the viewer should start on.
 *
 * @param languages - Options sent by the server
 * @param preferred - Preferred BCP-47 tags, most wanted first
 * @returns Original audio with subtitles by default: for each preferred tag,
 * in order, a `sub` option (exact, then base language: `es-MX` → `es-419` or
 * `es`, `es-ES` → `es` or `es-419`, `en-US` → `en`), then a `hardsub` one.
 * Only when no tag has either, a dub for the first tag that has one. Then the
 * first sub, the first hardsub, the first option; `undefined` when none
 */
export const chooseInitialLanguage = (
  languages: readonly PlaybackLanguageOption[],
  preferred: readonly string[]
): PlaybackLanguageOption | undefined => {
  const ofKind = (wanted: PlaybackLanguageOption['kind']) =>
    languages.filter(({ kind }) => kind === wanted)
  const [subs, hardsubs, dubs] = [
    ofKind('sub'),
    ofKind('hardsub'),
    ofKind('dub'),
  ]
  const tags = preferred.filter(Boolean)
  for (const tag of tags) {
    const match = findForLanguage(subs, tag) ?? findForLanguage(hardsubs, tag)
    if (match) return match
  }
  for (const tag of tags) {
    const match = findForLanguage(dubs, tag)
    if (match) return match
  }
  return subs[0] ?? hardsubs[0] ?? languages[0]
}

/**
 * Resolves an option's candidate ids to source objects, in option order.
 *
 * @param option - Chosen option, if any
 * @param sources - Every playable source of the episode
 */
export const resolveOptionSources = <T extends { id: number }>(
  option: PlaybackLanguageOption | undefined,
  sources: readonly T[]
): T[] => {
  if (!option) return []
  const byId = new Map(sources.map((source) => [source.id, source]))
  return option.sources.flatMap((id) => {
    const source = byId.get(id)
    return source ? [source] : []
  })
}

/**
 * Preferred BCP-47 tags: the explicit preference first, then the browser's.
 *
 * @param preferredLanguage - Optional explicit preference (no persistence yet)
 * @param browserLanguages - Defaults to `navigator.languages`
 */
export const preferredLanguages = (
  preferredLanguage?: string,
  browserLanguages: readonly string[] = typeof navigator === 'undefined'
    ? []
    : (navigator.languages ?? [])
): string[] =>
  [preferredLanguage, ...browserLanguages].filter((tag): tag is string =>
    Boolean(tag)
  )
