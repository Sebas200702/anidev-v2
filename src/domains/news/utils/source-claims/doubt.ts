/**
 * The whole sentences a quote was cut from, and whether they deny or doubt
 * what it says. Holding a true one is fine; passing a false one is not.
 *
 * @module domains/news/utils/source-claims/doubt
 */
import { wordsOf } from './words'

const DOUBT = [
  /\?/,
  /n['’]t\b/i,
  /\b(?:not|cannot|never|nor|neither|none|nobody|nothing|without|yet to)\b/i,
  /\b(?:false(?:ly|hood)?|fake|hoax|untrue|incorrect|joke|parody|satir\w*|april fools?)\b/i,
  /\b(?:den(?:y|ies|ied|ying|ials?)|refut\w*|debunk\w*|dismiss\w*|disput\w*|retract\w*|cancel\w*|scrapp\w*|shelved)\b/i,
  /\b(?:rumou?r\w*|reportedly|alleg\w*|unconfirmed|unverified|supposed\w*|speculat\w*|leak\w*|claims?|claimed)\b/i,
  /\b(?:if|unless|whether|would|could|should|might|possibl[ey]|perhaps|maybe|probabl[ey]|likely|expected|hop(?:e|es|ed|ing)|wish\w*)\b/i,
  // "May 2" and "in May" are the month; "Sousou no Frieren" is a title.
  /\bmay\b|^May (?!\d)/,
  /(?:^no\b(?!\.? ?\d))|(?:\b(?:is|are|was|were|has|have|had|with|of|say|says|said) no\b)/i,
  /\bno (?:one|longer|plans?|confirmation|official|evidence|proof|truth|word|such)\b/i,
  /\b(?:no (?:es|ha|han|se|hay|fue|sera|esta)|fals[oa]|nieg\w*|nego|negaron|desm[ie]\w*|supuest\w*|nunca|quizas?|tal vez|podria\w*|sin confirmar)\b/i,
]
/** The next sentence may take it all back: "This is not true." */
const BACK =
  /^(?:this|that|it|the|these|those|but|however|esto|eso|la|el|pero)\b/i

const plain = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '')
const isDoubt = (text: string) =>
  DOUBT.some((pattern) => pattern.test(plain(text)))

const SENTENCE =
  /(?<=[.!?]["”’')]*)(?<!\b(?:mr|mrs|ms|dr|st|vs|vol|no|jr|sr|\p{L})\.)\s+/iu

/** Every sentence some copy of the quote touches, with the one after it. */
export const sentencesAround = (paragraph: string, quote: string) => {
  const sentences = paragraph.split(SENTENCE)
  const owners = sentences.flatMap((text, at) => wordsOf(text).map(() => at))
  const words = sentences.flatMap(wordsOf)
  const wanted = wordsOf(quote)
  const touched = new Set<number>()
  words.forEach((_, from) => {
    if (!wanted.every((word, at) => words[from + at] === word)) return
    for (let at = 0; at < wanted.length; at++) touched.add(owners[from + at])
  })
  const own = sentences.filter((_, at) => touched.has(at))
  const isDoubted =
    own.some(isDoubt) ||
    [...touched].some((at) => {
      const next = sentences[at + 1] ?? ''
      return BACK.test(next) && isDoubt(next)
    })
  return { sentence: own.join(' ') || quote, isDoubted }
}
