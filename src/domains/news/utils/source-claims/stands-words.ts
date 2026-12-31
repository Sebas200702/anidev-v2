/**
 * The words by which a sentence is matched with a page sentence.
 *
 * @module domains/news/utils/source-claims/stands-words
 */
import { isJob } from './job-words'
import { wordsOf } from './words'

/** They say which way it goes: who from whom, what before what. */
const WAY = new Set(wordsOf('before after from to by'))

/** They assert nothing: a sentence may hold them that its page does not. */
const EMPTY = new Set(
  wordsOf(`a an the this that these those it its is are was were be been being
  am has have had do does did and or but of in on at for with as
  also both while which who whom whose where when there here s t their than
  then so such into onto over about during will series work`)
)

export const isEmptyWord = (word: string) => EMPTY.has(word)
/** No name, act or thing: a word of grammar, whether it says a way or not. */
export const isFunction = (word: string) => EMPTY.has(word) || WAY.has(word)

/** One meaning each; a word of a group stands for any other of it. */
const GROUPS = [
  'premiere premieres premiered premiering debut debuts debuted debuting air airs aired airing broadcast broadcasts broadcasting start starts started starting begin begins began begun',
  'announce announces announced announcing announcement reveal reveals revealed revealing confirm confirms confirmed',
  'publish publishes published publishing serialize serializes serialized serializing serialization release releases released releasing',
  'launch launches launched launching',
  'perform performs performed performing performer sing sings sang sung singing singer',
  'direct directs directed directing director direction',
  'write writes wrote written writing writer screenwriter',
  'compose composes composed composing composer composition',
  'design designs designed designing designer',
  'illustrate illustrates illustrated illustrating illustrator illustration',
  'produce produces produced producing producer production animate animates animated animating animation',
  'voice voices voiced voicing cast casts play plays played playing star stars starred starring',
  'adapt adapts adapted adapting adaptation',
  'follow follows followed following center centers centered tell tells told',
  'end ends ended ending finale conclude concludes concluded',
  'join joins joined joining',
  'return returns returned returning reprise reprises reprised reprising',
  'delay delays delayed postpone postpones postponed',
  'cancel cancels cancelled canceled cancellation',
  'die dies died death dead',
  'character characters',
  'design designs',
  'volume volumes',
  'chapter chapters',
  'episode episodes',
  'season seasons',
  '2 second',
  '3 third',
  '4 fourth',
  'opening',
  'insert',
  'first',
  'new',
  'final',
].map(wordsOf)

const SAME = new Map(
  GROUPS.flatMap((group) => group.map((word) => [word, group[0]] as const))
)

/** Plural and the ordinal of a day apart, a word is itself. */
export const plain = (word: string): string => {
  const bare = word.replace(/^(\d+)(?:st|nd|rd|th)$/, '$1')
  const found = SAME.get(bare)
  if (found) return found
  const single = bare.length > 3 ? bare.replace(/(?<!s)s$/, '') : bare
  return SAME.get(single) ?? single
}

/** `from kyoto`, `before manga`: each word of a way with what it leads to. */
export const waysOf = (text: string): string[] => {
  const words = wordsOf(text).filter((word) => !EMPTY.has(word))
  return words.flatMap((word, at) =>
    WAY.has(word) ? [`${word} ${plain(words[at + 1] ?? '')}`] : []
  )
}

const WHEN = new Set(
  wordsOf(`january february march april may june july august september october
  november december winter spring summer fall autumn`)
)

const ACTS = new Set(GROUPS.map((group) => group[0]))

/** What has to stand beside the names of its own clause. */
export const isAct = (word: string) => ACTS.has(plain(word)) || isJob(word)
export const isWhen = (word: string) => /\d/.test(word) || WHEN.has(word)

const NEGATION = new RegExp(
  [
    String.raw`(?<![\p{L}\p{N}])(?:not(?! only)|never|cannot|nor|neither|none|`,
    String.raw`no|without|former(?:ly)?|unable|refus\p{L}+|`,
    String.raw`declin\p{L}+)(?![\p{L}\p{N}])|n['’]t\b`,
  ].join(''),
  'iu'
)
/** `Yoru no Brunch`, `No. 6`: no negation. */
const NAME_NO = /\p{Lu}[\p{L}\p{M}]* no \p{Lu}|\b[Nn]o\.? ?\d/gu

export const isNegated = (text: string) =>
  NEGATION.test(text.replace(NAME_NO, ' '))

/** Who is not sure, or what is not done yet. */
export const HEDGES = [
  /\bplan(?:s|ned|ning)?\b/i,
  /\b(?:may|might|could|possibly|perhaps)\b(?! \d)/,
  /\b(?:would|should)\b/i,
  /\b(?:expect(?:s|ed|ing)?|slated|scheduled|set to|due|tentative(?:ly)?)\b/i,
  /\b(?:reportedly|according|rumou?r(?:s|ed)?|alleged(?:ly)?|claim(?:s|ed)?|said to)\b/i,
  new RegExp(
    [
      String.raw`\b(?:hop(?:e|es|ed|ing)|aim(?:s|ed|ing)?|intend(?:s|ed|ing)?|`,
      String.raw`want(?:s|ed)?|if)\b`,
    ].join(''),
    'i'
  ),
]

/** Said of the wrong one they do harm: no paragraph rescues them. */
export const GRAVE_ACT = new RegExp(
  [
    String.raw`\b(?:die[ds]?|dying|dead|death|replac\w+|leav(?:es?|ing)|left|`,
    String.raw`depart\w*|arrest\w*|sued?|lawsuit|accus\w+|acquir\w+|fired)\b`,
  ].join(''),
  'i'
)
/** Somebody's own words are never ours to say. */
export const FIRST_PERSON = /\b(?:I|my|we|our)\b|\bI['’]/
export const PERSON_PRONOUN = /\b(?:he|she|him|her|his)\b/i
