/**
 * Which sources and languages match the version the room watches.
 *
 * @module domains/player/engines/episode/room-version/fit
 * @remarks
 * A source nobody measured counts as matching: {@link noteCut} checks it when
 * it opens, before a frame of it is shown.
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import {
  languageKey,
  type PlaybackLanguageOption,
} from '@player/engines/episode/languages'
import {
  isSameCut,
  type RoomVersion,
  roomSessionStore,
} from '@player/services/room-state'

type CutContext = Pick<
  EpisodeContext,
  'item' | 'durations' | 'isApart' | 'data' | 'option'
>

/** The version to match, `undefined` alone or when nothing here matches it. */
export const roomVersionOf = (ctx: CutContext): RoomVersion | undefined => {
  const { room, version } = roomSessionStore.getState()
  if (!room || !version || ctx.isApart) return undefined
  return version.uid === ctx.item?.uid ? version : undefined
}

/** Whether source `id` may play in this room. */
export const fitsRoom = (ctx: CutContext, id: string): boolean => {
  const version = roomVersionOf(ctx)
  const seconds = ctx.durations?.[id]
  return !version || !seconds || isSameCut(seconds, version.seconds)
}

/** Whether any server of the option may play in this room. */
export const isOptionOn = (
  ctx: CutContext,
  option: PlaybackLanguageOption
): boolean =>
  !roomVersionOf(ctx) || option.sources.some((id) => fitsRoom(ctx, id))

/**
 * The options to try in this room, best first: the wanted one, its language in
 * another form (subtitles instead of a dub), the host's, and the rest.
 */
export const optionsForRoom = (
  ctx: CutContext,
  wanted: PlaybackLanguageOption | undefined = ctx.option
): PlaybackLanguageOption[] => {
  const hostKey = roomVersionOf(ctx)?.key
  const rank = (option: PlaybackLanguageOption) => {
    if (wanted && languageKey(option) === languageKey(wanted)) return 0
    if (option.language === wanted?.language) return 1
    return languageKey(option) === hostKey ? 2 : 3
  }
  return (ctx.data?.languages ?? [])
    .filter((option) => isOptionOn(ctx, option))
    .toSorted((a, b) => rank(a) - rank(b))
}

/** What to play in this room instead of `wanted`, itself when it matches. */
export const optionForRoom = (
  ctx: CutContext,
  wanted?: PlaybackLanguageOption
): PlaybackLanguageOption | undefined =>
  roomVersionOf(ctx) ? optionsForRoom(ctx, wanted)[0] : wanted

/**
 * Notes how long the source just opened lasts.
 *
 * @throws When it is not the room's cut; failover then tries the next one
 */
export const noteCut = (ctx: EpisodeContext, id: string): void => {
  const { duration } = ctx.video
  if (!Number.isFinite(duration) || duration <= 0) return
  ctx.durations = { ...ctx.durations, [id]: duration }
  if (!fitsRoom(ctx, id)) throw new Error('other-cut')
}

/** What this device plays, for the room to take or compare. */
export const cutOf = (ctx: EpisodeContext) => {
  const seconds = ctx.playing && ctx.durations?.[ctx.playing.id]
  if (!seconds || !ctx.item || !ctx.option) return null
  return {
    uid: ctx.item.uid,
    key: languageKey(ctx.option),
    seconds,
    isApart: ctx.isApart === true,
  }
}
