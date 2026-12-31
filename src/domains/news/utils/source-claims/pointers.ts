/**
 * Whom a sentence without a name speaks of: somebody by a job, a noun or a
 * pronoun, or a character of the premise.
 *
 * @module domains/news/utils/source-claims/pointers
 */
import { premiseReader } from './premise-words'
import { without } from './strip'
import type { Told } from './supported'
import { titlesOf } from './titles'

export const JOB = new RegExp(
  [
    String.raw`\b(?:directors?|(?:script|screen)?writers?|authors?|creators?|`,
    String.raw`mangakas?|novelists?|illustrators?|composers?|singers?|`,
    String.raw`musicians?|vocalists?|artists?|performers?|actors?|`,
    String.raw`actress(?:es)?|seiyuus?|the (?:star|talent|idol)s?|producers?|`,
    String.raw`designers?|animators?|filmmakers?|showrunners?|editors?|`,
    String.raw`veterans?|newcomers?|celebrit(?:y|ies)|(?:voice|man|woman|`,
    String.raw`people|person|mind|force) behind|(?:lead|main|new|`,
    String.raw`former) voice)\b|['’]s voice\b`,
  ].join(''),
  'gi'
)
/** Many people at once: what is said of them is checked, but holds nothing. */
const GROUP =
  /\b(?:the|its|main|whole|entire|original|production|voice|more|further|additional)(?: voice)? (?:cast|staff|crew|team)\b/i
const PRONOUN = /\b(?:he|she|him|his|her|hers|himself|herself)\b/i
const OPENS = /^\W*(?:he|she|his|her|they|their)\b/i
/** `a young girl who misses her brother`: the sentence names its own. */
const OWN_NOUN =
  /\b(?:an?|two|three|four|young|whose)\b[^.]*\b(?:his|her|him|she|he|himself|herself)\b/i
/** `The pace is slow` tells of a work; `The legend is gone` may not. */
const OF_WORK = new RegExp(
  [
    String.raw`\b(?:story|stories|series|anime|show|season|episodes?|film|`,
    String.raw`movie|manga|novels?|adaptation|project|production|work|original|`,
    String.raw`source|first|second|third|final|new|next|opening|ending|theme|`,
    String.raw`songs?|music|soundtrack|trailer|teaser|video|visual|premiere|`,
    String.raw`broadcast|releases?|stream(?:ing)?|service|platform|studio|`,
    String.raw`network|channel|magazine|volumes?|chapters?|publisher|`,
    String.raw`announcement|news|details|cast|staff|plot|premise|tale|world|`,
    String.raw`setting|journey|pace|tone|narrative|events?|heroine|hero|`,
    String.raw`protagonist|characters?|titles?|names?|dates?|schedule|list|`,
    String.raw`website|site)\b`,
  ].join(''),
  'i'
)
/** `This is`, `That follows`: no noun at all. */
const BARE = /^(?:is|are|was|were|marks|makes|means|comes|follows|will)\b/i

/** Characters have no studio: `he` of such a sentence works on the series. */
const AT_WORK =
  /\b(?:studio|production|series|show|anime|role|project|season|crew|staff|cast|recording)\b/i

/** A sentence that leaves the plot for the work itself. */
export const isAtWork = (text: string) => AT_WORK.test(text)

export type Topic = 'person' | 'story' | 'none'
/** `job` and `pronoun` point at one person, for sure. */
export type PointedBy = 'job' | 'pronoun' | 'group' | 'maybe'

type Read = { pointed: PointedBy | null; isStory: boolean }
const PLOT: Read = { pointed: null, isStory: true }
const NOBODY: Read = { pointed: null, isStory: false }
const at = (pointed: PointedBy): Read => ({ pointed, isStory: false })

/** `he`, `her`: whoever came before, or a noun of the same sentence. */
const pronounIn = (text: string, topic: Topic, isNamed: boolean): Read => {
  if (topic === 'story') return isAtWork(text) ? at('maybe') : PLOT
  if (topic === 'person') return isNamed ? PLOT : at('pronoun')
  return OWN_NOUN.test(text) ? PLOT : at('maybe')
}

/** After a person, `The legend walked away`. */
const isUnknownNoun = (text: string) => {
  const [, noun] =
    /^\W*(?:the|this|that|these|those) ((?:[^\s]+ ?){1,3})/i.exec(text) ?? []
  return !!noun && !OF_WORK.test(noun) && !BARE.test(noun)
}

/** Without a job in it: a pronoun, the whole cast, or some unknown noun. */
const vaguelyIn = (text: string, topic: Topic, isNamed: boolean): Read => {
  if (PRONOUN.test(text) || OPENS.test(text)) {
    return pronounIn(text, topic, isNamed)
  }
  if (GROUP.test(text)) return at('group')
  return topic === 'person' && isUnknownNoun(text) ? at('maybe') : NOBODY
}

/** Reads one sentence without a person's name after another. */
export const pointerReader = (story: Told) => {
  const premise = premiseReader(story, JOB, PRONOUN)
  const titles = titlesOf(story)
  return (sentence: string, topic: Topic): Read => {
    const text = without(sentence, titles)
    const isPlot = premise.shared(text) >= 2
    if (OPENS.test(text) && topic === 'person') return at('pronoun')
    if (text.search(JOB) >= 0) return isPlot ? PLOT : at('job')
    const isNamed = premise.names(text)
    if (isPlot || (topic !== 'person' && isNamed)) return PLOT
    return vaguelyIn(text, topic, isNamed)
  }
}
