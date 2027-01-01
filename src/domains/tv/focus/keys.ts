/**
 * Reads the keys of a TV remote.
 *
 * @module domains/tv/focus/keys
 * @remarks
 * Every brand names them its own way: Android TV and Google TV send the
 * standard names, LG (webOS) and Samsung (Tizen) send bare codes with an empty
 * or `Unidentified` name. Names win; codes are the fallback.
 */
import type { Direction, TvKey } from './types'

const BY_NAME: Readonly<Record<string, TvKey>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'enter',
  Select: 'enter',
  Accept: 'enter',
  Escape: 'back',
  Backspace: 'back',
  GoBack: 'back',
  BrowserBack: 'back',
  XF86Back: 'back',
  MediaPlayPause: 'play-pause',
  MediaPlay: 'play',
  MediaPause: 'pause',
  MediaStop: 'stop',
  MediaRewind: 'rewind',
  MediaFastForward: 'forward',
  MediaTrackNext: 'next',
  MediaTrackPrevious: 'previous',
}

const BY_CODE: Readonly<Record<number, TvKey>> = {
  13: 'enter',
  19: 'pause',
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down',
  // Android's D-pad center, as some TV browsers pass it on.
  23: 'enter',
  // Back: webOS, Tizen.
  461: 'back',
  10009: 'back',
  412: 'rewind',
  413: 'stop',
  415: 'play',
  417: 'forward',
  10232: 'previous',
  10233: 'next',
  10252: 'play-pause',
}

const DIRECTIONS: readonly TvKey[] = ['up', 'down', 'left', 'right']

/** The remote key behind a keyboard event, `undefined` for any other key. */
export const readTvKey = (
  event: Pick<
    KeyboardEvent,
    'key' | 'keyCode' | 'ctrlKey' | 'altKey' | 'metaKey'
  >
): TvKey | undefined => {
  if (event.ctrlKey || event.altKey || event.metaKey) return undefined
  const named = BY_NAME[event.key]
  if (named) return named
  const isUnnamed = !event.key || event.key === 'Unidentified'
  return isUnnamed ? BY_CODE[event.keyCode] : undefined
}

/** Whether the key is one of the four arrows. */
export const isDirection = (key: TvKey | undefined): key is Direction =>
  key !== undefined && DIRECTIONS.includes(key)
