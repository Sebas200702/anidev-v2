/**
 * DOM painting of the karaoke fill: word cursor and word state.
 *
 * @module domains/player/components/LyricsStage/karaoke-paint
 */
import { getWordFill } from '@player/utils/lyric-timing'

type WordState = 'past' | 'active' | 'future'

interface WordTrack {
  element: HTMLElement
  startMs: number
  endMs: number
  painted: string
  state: WordState
}

/** Words of the active line, in time order, with their last painted value. */
export interface KaraokeTrack {
  words: WordTrack[]
  cursor: number
}

/** Reads the words currently rendered under `root`. */
export const collectKaraoke = (root: HTMLElement): KaraokeTrack => ({
  cursor: -1,
  words: [...root.querySelectorAll<HTMLElement>('[data-lyric-word]')].map(
    (element) => ({
      element,
      startMs: Number(element.dataset.start),
      endMs: Number(element.dataset.end),
      painted: '',
      state: 'future' as WordState,
    })
  ),
})

/** Index of the first word that has not finished at `now`. */
const findCursor = (words: WordTrack[], now: number): number => {
  let low = 0
  let high = words.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (words[middle].endMs <= now) low = middle + 1
    else high = middle
  }
  return low
}

const getState = (
  { startMs, endMs }: { startMs: number; endMs: number },
  now: number
): WordState => {
  if (now < startMs) return 'future'
  return now >= endMs ? 'past' : 'active'
}

const paintState = (word: WordTrack, now: number) => {
  const state = getState(word, now)
  if (state === word.state) return
  word.state = state
  word.element.dataset.state = state
}

const paintFill = (word: WordTrack, now: number) => {
  const fill = getWordFill({ text: '', ...word }, now)
  const value = `${(fill * 100).toFixed(1)}%`
  if (value === word.painted) return
  word.painted = value
  word.element.style.setProperty('--p', value)
}

/**
 * Paints one frame at `now` (ms, offset included). States of every word are
 * kept; the fill (`--p`) is only rewritten between the previous and the
 * current cursor. With reduced motion only the state changes.
 */
export const paintKaraoke = (
  track: KaraokeTrack,
  now: number,
  isReduced: boolean
) => {
  const { words } = track
  for (const word of words) paintState(word, now)
  if (isReduced) return
  const cursor = findCursor(words, now)
  const from = track.cursor < 0 ? 0 : Math.min(track.cursor, cursor)
  const to =
    track.cursor < 0
      ? words.length - 1
      : Math.min(words.length - 1, Math.max(track.cursor, cursor) + 1)
  for (let position = from; position <= to; position++)
    paintFill(words[position], now)
  track.cursor = cursor
}
