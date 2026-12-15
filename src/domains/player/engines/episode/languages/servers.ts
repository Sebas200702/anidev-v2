/**
 * Servers the viewer can pick by hand for a language option.
 *
 * @module domains/player/engines/episode/languages/servers
 * @remarks
 * Automatic failover only walks the sources of the chosen option (it never
 * crosses from soft to built-in subtitles), but the manual list also offers
 * the other way to watch the same language: a soft option shows its built-in
 * (hardsub) servers and the other way round. Picking one of them moves the
 * viewer to that option.
 */
import { languageKey, type PlaybackLanguageOption } from './options'

/** One selectable server and the option it plays under. */
export interface ServerChoice<T> {
  source: T
  option: PlaybackLanguageOption
}

const SIBLING_KIND = { sub: 'hardsub', hardsub: 'sub' } as const

/**
 * @param current - The chosen option
 * @param languages - Every option of the episode
 * @param sources - Every playable source of the episode
 * @returns The option's own servers first, then those of the sibling option
 * (same language, soft ↔ built-in); a dub has only its own
 */
export const serverChoices = <T extends { id: string }>(
  current: PlaybackLanguageOption | undefined,
  languages: readonly PlaybackLanguageOption[],
  sources: readonly T[]
): ServerChoice<T>[] => {
  if (!current) return []
  const byId = new Map(sources.map((source) => [source.id, source]))
  const siblingKind =
    current.kind === 'dub' ? undefined : SIBLING_KIND[current.kind]
  const sibling = siblingKind
    ? languages.find(
        ({ kind, language }) =>
          kind === siblingKind && language === current.language
      )
    : undefined
  const seen = new Set<string>()
  return [current, sibling].flatMap((option) =>
    (option?.sources ?? []).flatMap((id) => {
      const source = byId.get(id)
      if (!option || !source || seen.has(id)) return []
      seen.add(id)
      return [{ source, option }]
    })
  )
}

/** Whether two options are the same choice. */
export const isSameOption = (
  a: PlaybackLanguageOption | undefined,
  b: PlaybackLanguageOption
): boolean => a !== undefined && languageKey(a) === languageKey(b)
