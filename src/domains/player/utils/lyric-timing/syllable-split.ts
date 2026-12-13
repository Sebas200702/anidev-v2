/**
 * Splits a word into weighted pieces by script.
 *
 * @module domains/player/utils/lyric-timing/syllable-split
 * @remarks
 * Latin text weighs one per vowel group, kana one per mora, CJK ideographs
 * and Hangul blocks one each. Pieces always concatenate back to the word.
 */

/** A piece of a word and the share of the sung time it gets. */
export interface SyllablePiece {
  text: string
  weight: number
}

const VOWEL = /[aeiouyáéíóúüàèìòùâêîôûäëïöãõ]/i
const SMALL_KANA = /[ゃゅょャュョ]/
const KANA = /[぀-ヿ]/
const CJK = /[㐀-䶿一-鿿]/
const HANGUL = /[가-힯]/
const PUNCTUATION = /[\p{P}\p{S}]/u

type Kind = 'kana' | 'cjk' | 'hangul' | 'punct' | 'latin'

const kindOf = (char: string): Kind => {
  if (KANA.test(char) && char !== '・') return 'kana'
  if (CJK.test(char)) return 'cjk'
  if (HANGUL.test(char)) return 'hangul'
  if (PUNCTUATION.test(char) && char !== "'" && char !== '’') return 'punct'
  return 'latin'
}

const splitLatin = (run: string): string[] => {
  const chars = [...run]
  const groups: { start: number; end: number }[] = []
  for (let i = 0; i < chars.length; i++) {
    if (!VOWEL.test(chars[i])) continue
    const start = i
    while (i + 1 < chars.length && VOWEL.test(chars[i + 1])) i++
    groups.push({ start, end: i + 1 })
  }
  if (groups.length < 2) return [run]
  const cuts = groups.slice(1).map((group, position) => {
    const previousEnd = groups[position].end
    return previousEnd + (group.start - previousEnd >= 2 ? 1 : 0)
  })
  const pieces: string[] = []
  let from = 0
  for (const cut of cuts) {
    pieces.push(chars.slice(from, cut).join(''))
    from = cut
  }
  pieces.push(chars.slice(from).join(''))
  return pieces
}

const splitKana = (run: string): string[] =>
  [...run].reduce<string[]>((pieces, char) => {
    if (SMALL_KANA.test(char) && pieces.length > 0)
      pieces[pieces.length - 1] += char
    else pieces.push(char)
    return pieces
  }, [])

const pushRun = (pieces: SyllablePiece[], kind: Kind, run: string) => {
  if (kind === 'punct') {
    const last = pieces[pieces.length - 1]
    if (last) last.text += run
    else pieces.push({ text: run, weight: 0 })
    return
  }
  const parts =
    kind === 'latin'
      ? splitLatin(run)
      : kind === 'kana'
        ? splitKana(run)
        : [...run]
  for (const text of parts) pieces.push({ text, weight: 1 })
}

/**
 * Splits one word (no spaces) into weighted pieces and counts its
 * punctuation pauses. Leading punctuation joins the first piece.
 */
export const splitWord = (
  word: string
): { pieces: SyllablePiece[]; pauses: number } => {
  const pieces: SyllablePiece[] = []
  let pauses = 0
  let kind: Kind | undefined
  let run = ''
  for (const char of word) {
    const next = kindOf(char)
    const isRun =
      next === kind && (next === 'latin' || next === 'punct' || next === 'kana')
    if (!isRun && run) pushRun(pieces, kind as Kind, run)
    run = isRun ? run + char : char
    kind = next
    if (next === 'punct') pauses++
  }
  if (run) pushRun(pieces, kind as Kind, run)
  const [first, second] = pieces
  if (first && first.weight === 0 && second) {
    second.text = first.text + second.text
    pieces.shift()
  }
  return { pieces, pauses }
}
