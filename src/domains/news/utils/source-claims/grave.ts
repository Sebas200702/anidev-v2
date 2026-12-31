/**
 * What holds the whole draft: grave words about people, which only the event
 * of the story or a news line backs, and a person denied something. Such a
 * sentence is not only cut, for the page may tell what the claims missed.
 *
 * @module domains/news/utils/source-claims/grave
 */
import { readPeople } from './people'
import { without } from './strip'
import { type Told, termsOf } from './supported'
import { premiseOf, titlesOf } from './titles'
import { CONTEXT } from './vocabulary'
import { holds, wordsOf } from './words'

/** "The late Abe", never "late 2027" or a late-night slot. */
const LATE = String.raw`(the|his|her|their) late (?!night|in |\d|spring|summer|fall|autumn|winter|january|february|march|april|may |june|july|august|september|october|november|december|\w+ (slot|night))`

const FAMILIES = [
  String.raw`\b(die|dies|died|dying|death|deaths|dead|deceased|pass(ed|es|ing) away)\b|\b${LATE}|\b(lost|loses?|losing|t(ook|akes?)) (his|her|their)( own)? li(fe|ves)\b|\b(funeral|obituary)\b`,
  String.raw`\b(arrest(s|ed|ing)?|detain(s|ed|ing|ee)?|detention|custody|police|jail(ed)?|prison|imprison(ed|ment)|handcuff(s|ed))\b`,
  String.raw`\b(charg(e|es|ed)|accus(e|es|ed|ing|ations?)|convict(s|ed|ing|ions?)|guilty|indict(ed|ment)|sentenced)\b`,
  String.raw`\b(lawsuits?|sues?|sued|suing)\b`,
  String.raw`\b(assault(s|ed|ing)?|harass(es|ed|ing|ment)?|abus(e|es|ed|ing|ive|er)|molest(ed|ing|ation)?|rap(e|ed|ist)|misconduct)\b`,
  String.raw`\b(frauds?|fraudulent(ly)?|plagiari(sm|s(e|es|ed|ing)|z(e|es|ed|ing)|sts?)|embezzle(d|ment)|theft|stole|stolen)\b`,
  String.raw`\b(kill(s|ed|ing|ings)?|murder(s|ed|er|ers|ing)?|suicides?|overdosed?)\b`,
  String.raw`\b(hospital\w*|ill|illness(es)?|injur(e|es|ed|y|ies)|cancers?|tumou?rs?|diagnos\w+)\b`,
  String.raw`\b(leuka?emia|lymphoma|melanoma|carcinoma|sarcoma|myeloma|metasta\w+|malignan\w+|chemotherapy|radiotherapy)\b`,
  String.raw`(?<!brush )\bstrokes?\b(?! of (genius|luck|midnight|the (brush|pen)))|\b(heart (attacks?|failure|disease|condition|problems?)|cardiac|aneurysm|h(a)?emorrhage|seizures?|coma|dementia|alzheimer|parkinson|pneumonia|covid)\b`,
  String.raw`\b(surger(y|ies)|surgical|ambulance|unconscious|sick(ness)?|disease|medical (treatment|condition|care|reasons|leave)|(ill|poor|failing|mental) health|health (issues?|problems?|conditions?|reasons|concerns|scare)|recovering from)\b`,
  String.raw`\b(stab(s|bed|bing|bings)?|arson\w*|attacked|attackers?|(arson|knife|terror|terrorist|fatal|deadly|violent|stabbing) attacks?|gunman|gunned|shootings?|shot dead|bomb(ing|ings)|massacres?|victims?|wound(s|ed)|stalk(ed|er|ers|ing)|beaten)\b`,
  String.raw`\b(accidents?|crash(ed|es)?|collision|drown(s|ed|ing)?|collaps(ed|es)|earthquakes?|tsunami|(went|gone|goes|reported) missing)\b`,
  String.raw`\b(cannabis|marijuana|cocaine|narcotics|drunk driving)\b`,
  String.raw`\b(retir(e|es|ed|ing|ement)|resign(s|ed|ing|ations?)?|st(ep|eps|epped|epping) (down|aside))\b`,
  String.raw`\b(fired|sacked|suspend(s|ed|ing)?|suspensions?|dismiss(ed|al)|blacklisted)\b`,
  String.raw`\bhiatus\b`,
  String.raw`\bscandals?\b`,
  String.raw`\b(divorc(e|es|ed|ing)|marri(ed|es|age|ages)|marry(ing)?|weddings?|husbands?|wife|wives|spouses?|fianc\w+|affairs?|pregnan(t|cy))\b`,
].map((source) => new RegExp(source))

export type GraveTopic = 'death' | 'health' | 'crime' | 'person'

/** Of each family, in the order above. */
const TOPICS: GraveTopic[] = [
  'death',
  ...new Array(5).fill('crime'),
  'death',
  ...new Array(4).fill('health'),
  'crime',
  'health',
  'crime',
]

const plain = (text: string) => ` ${wordsOf(text).join(' ')} `

/** @returns Leaves the names of works, songs and parts out of a text */
export const barerOf = (story: Told) => {
  /** Words of a title, a song or a part played are names, not news. */
  const names = [
    ...titlesOf(story),
    ...story.claims.flatMap((claim) =>
      claim.kind === 'cast' ? claim.text.split(': ') : termsOf(claim)
    ),
  ]
  return (text: string) => without(text, names).replaceAll('|', ' ')
}

/** Without the harmless phrases that hold a grave word. */
const wordsLeft = (text: string) =>
  plain(text).replace(/ (in|free of) charge /g, ' ')

/** @param text - Without its titles, as `barerOf` leaves it */
export const graveTopic = (text: string): GraveTopic | null => {
  const at = FAMILIES.findIndex((family) => family.test(wordsLeft(text)))
  return at === -1 ? null : (TOPICS[at] ?? 'person')
}

export const isGraveText = (text: string): boolean => graveTopic(text) !== null

export const graveIn = (sentences: string[], story: Told): string[] => {
  const { facts = [] } = story.input ?? {}
  const strip = barerOf(story)
  const bare = (text: string) => wordsLeft(strip(text))
  const news = facts
    .filter(({ text }) => !CONTEXT.test(text))
    .map(({ text }) => ({ text, said: bare(text) }))
  const plot = plain(premiseOf(story))
  const people = readPeople(sentences, story)
  return sentences.filter((sentence, index) => {
    const left = bare(sentence)
    const { names: named, isStory } = people[index]
    return FAMILIES.some(
      (family, at) =>
        family.test(left) &&
        !(at === 0 && story.events.includes('death')) &&
        // Somebody dies in the very premise we store.
        !(isStory && family.test(plot)) &&
        !news.some(
          ({ text, said }) =>
            family.test(said) && named.every((name) => holds(text, name))
        )
    )
  })
}

/** The sentences for which a person has to see the draft whole. */
export const holdingIn = (
  sentences: string[],
  story: Told,
  pages: readonly string[] = [],
  isTitle = false
): string[] => {
  const grave = new Set(graveIn(sentences, story))
  return readPeople(sentences, story, pages, isTitle)
    .filter(({ text, isDenied }) => isDenied || grave.has(text))
    .map(({ text }) => text)
}
