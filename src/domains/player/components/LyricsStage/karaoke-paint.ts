/**
 * DOM painting of the karaoke fill: syllable cursor, letters and word state.
 *
 * @module domains/player/components/LyricsStage/karaoke-paint
 */
import { getWordFill } from '@player/utils/lyric-timing'

/** Share of the letter sweep that overlaps the next letter. */
const LETTER_STAGGER = 0.6

type WordState = 'past' | 'active' | 'future'

interface SyllableTrack {
  element: HTMLElement
  startMs: number
  endMs: number
  letters: HTMLElement[]
  painted: string
  state: WordState
}

interface WordTrack {
  element: HTMLElement
  startMs: number
  endMs: number
  state: WordState
}

/** Elements of the active line, in time order, with their last painted value. */
export interface KaraokeTrack {
  syllables: SyllableTrack[]
  words: WordTrack[]
  cursor: number
}

/** Reads the words and syllables currently rendered under `root`. */
export const collectKaraoke = (root: HTMLElement): KaraokeTrack => ({
  cursor: -1,
  syllables: [...root.querySelectorAll<HTMLElement>('[data-lyric-syl]')].map(
    (element) => ({
      element,
      startMs: Number(element.dataset.start),
      endMs: Number(element.dataset.end),
      letters: [
        ...element.querySelectorAll<HTMLElement>('[data-lyric-letter]'),
      ],
      painted: '',
      state: 'future' as WordState,
    })
  ),
  words: [...root.querySelectorAll<HTMLElement>('[data-lyric-word]')].map(
    (element) => ({
      element,
      startMs: Number(element.dataset.start),
      endMs: Number(element.dataset.end),
      state: 'future' as WordState,
    })
  ),
})

/** Index of the first syllable that has not finished at `now`. */
const findCursor = (syllables: SyllableTrack[], now: number): number => {
  let low = 0
  let high = syllables.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (syllables[middle].endMs <= now) low = middle + 1
    else high = middle
  }
  return low
}

const bell = (progress: number): number => Math.sin(Math.PI * progress)
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

/** Lift, scale and glow ramp up over the first fifth of the syllable. */
const getLift = (fill: number, state: WordState): number =>
  state === 'active' ? clamp01(fill * 5) : 0

const paintSyllable = (syllable: SyllableTrack, now: number) => {
  const fill = getWordFill({ text: '', ...syllable }, now)
  const state = getState(syllable, now)
  if (state !== syllable.state) {
    syllable.state = state
    syllable.element.dataset.state = state
  }
  const value = `${(fill * 100).toFixed(1)}%`
  if (value === syllable.painted) return
  syllable.painted = value
  syllable.element.style.setProperty('--p', value)
  syllable.element.style.setProperty('--k', getLift(fill, state).toFixed(3))
  const count = syllable.letters.length
  syllable.letters.forEach((letter, position) => {
    const own = clamp01(
      fill * (1 + LETTER_STAGGER) - (position / count) * LETTER_STAGGER
    )
    letter.style.setProperty('--p', `${(own * 100).toFixed(1)}%`)
    letter.style.setProperty('--k', bell(own).toFixed(3))
  })
}

const getState = (
  { startMs, endMs }: { startMs: number; endMs: number },
  now: number
): WordState => (now < startMs ? 'future' : now >= endMs ? 'past' : 'active')

const paintWords = (words: WordTrack[], now: number) => {
  for (const word of words) {
    const state = getState(word, now)
    if (state === word.state) continue
    word.state = state
    word.element.dataset.state = state
  }
}

/**
 * Paints one frame at `now` (ms, offset included). Only syllables between
 * the previous and the current cursor are touched.
 */
export const paintKaraoke = (
  track: KaraokeTrack,
  now: number,
  isReduced: boolean
) => {
  paintWords(track.words, now)
  if (isReduced) return
  const { syllables } = track
  const cursor = findCursor(syllables, now)
  const from = track.cursor < 0 ? 0 : Math.min(track.cursor, cursor)
  const to =
    track.cursor < 0
      ? syllables.length - 1
      : Math.min(syllables.length - 1, Math.max(track.cursor, cursor) + 1)
  for (let position = from; position <= to; position++)
    paintSyllable(syllables[position], now)
  track.cursor = cursor
}
