/** Whole stories for the composer: a real page of an episode, and others. */
import { parseReading } from '@ai/agents/news-author/claim-line'
import { episodePage, RUN_A } from '@ai/__tests__/fixtures/new-episode-page'
import { factsOfReading } from '@news/utils/source-claims'
import { buildStoryInput } from '@news/utils/story-input'
import { material } from '@news/__tests__/utils/story-material'
import {
  article,
  claims,
  page as castPage,
} from '@news/__tests__/utils/full-article'
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  edit,
  page,
  readSourcePages,
  reading,
  state,
} from './gate-fakes'
import { denying } from './reader-fake'

export const NEWS =
  'Aniplex announced on Thursday that the MONOGATARI Series: OFF & MONSTER Season anime will receive a new episode called Yoimonogatari: Mayoi Snail.'
export const FILL =
  'The episode adds to the ongoing storyline of the Off and Monster arcs.'
export const TEASER =
  'The announcement was accompanied by a teaser trailer released by the company.'
const SIMBO =
  'Franchise veteran Akiyuki Simbo will again serve as chief director for Yoimonogatari: Mayoi Snail.'
export const ORPHAN =
  'All staff members had previously contributed to earlier episodes of the series.'
export const KAREN =
  'Eri Kitamura stars as Karen Araragi in the Wazamonogatari: Karen Ogre special.'
export const ABEMA =
  "The series began exclusive streaming on Japan's ABEMA service in July 2024, and its 14th episode aired in October 2024."
export const CRUNCHY =
  'Crunchyroll has also streamed the anime concurrently with its Japanese release.'

export const part = (text: string) => ({ subheading: null, text, factIds: [] })
const readPage = (one: object) =>
  readSourcePages.mockResolvedValue({ pages: [one], isSuspicious: false })

/** What the page of the episode verifies. */
export const episodeInput = () => {
  const given = material({ entries: [], signals: [] })
  const read = factsOfReading(
    parseReading(RUN_A),
    [episodePage],
    buildStoryInput(given)
  )
  return buildStoryInput(given, read?.facts)
}

/** Story 179. `isGiven`: with what its author wrote before the page was cut. */
export const episodeStory = (isGiven = true) => {
  state.entries = []
  state.facts = { labelled: true, titles: ['Yoimonogatari'], language: 'en' }
  readPage(episodePage)
  const others = [part([SIMBO, ORPHAN].join(' ')), part(KAREN)]
  authorNewsArticle.mockResolvedValue(
    authored(parseReading(RUN_A).claims, {
      headline: 'Monogatari Off & Monster Season gets Yoimonogatari episode',
      standfirst: FILL,
      body: [
        part([NEWS, FILL, TEASER].join(' ')),
        ...(isGiven ? others : []),
        part([ABEMA, CRUNCHY].join(' ')),
      ],
    })
  )
  reading.mockImplementation(denying(/ongoing storyline/, ORPHAN))
}

/** Ordinary news of a cast, with nothing wrong. */
export const castStory = () => {
  state.entries = []
  state.facts = {
    labelled: true,
    language: 'en',
    events: ['cast'],
    eventWork: 'Lanterns of Yohira',
    cast: ['Sanae: Emi Oka', 'Tetsu: Jiro Abe'],
  }
  readPage(castPage)
  const [first, second, third] = article.body.map(({ text }) => text)
  const last = third.split(' The studio')[0]
  const body = [first, second.replace(/ The opening[^.]*\./, ''), last]
  const given = { ...article, body: body.map(part) }
  authorNewsArticle.mockResolvedValue(authored(claims, given))
  return given
}

const COPIES = [
  'On October 2 the show returns to television screens across the whole country.',
  'The staff said fans should look forward to seeing the journey continue again.',
  'A visual was released that shows the heroes walking through a snowy forest.',
  'A second trailer was shown to the audience at the end of the event.',
]
const LIE = 'The show will premiere in Fall 2019 on television.'
const WHO = 'Keiichiro Saito is the director.'

/** Every author copies or tells what is false, and no edit is enough. */
export const worstStory = () => {
  const paragraphs = [...page.paragraphs, ...COPIES]
  readPage({ ...page, paragraphs })
  const written = (model: string, ...texts: string[]) => ({
    ...authored([claim, director], {
      headline: 'Sousou no Frieren has a date',
      standfirst: 'The journey has a date.',
      body: [part(texts.join(' '))],
    }),
    model,
  })
  authorNewsArticle
    .mockResolvedValueOnce(written('openai/gpt-oss-120b', WHO, ...COPIES))
    .mockResolvedValueOnce(
      written('@cf/mistralai/mistral-small-3.1-24b-instruct', COPIES[0], LIE)
    )
    .mockResolvedValue(written('gemini-3.5-flash-lite', COPIES[0], LIE, WHO))
  reading.mockImplementation(denying(/date\.$/, WHO))
}

/** The announcement in another order, as a good editor returns it. */
export const TURNED =
  'The MONOGATARI Series: OFF & MONSTER Season anime will receive a new episode called Yoimonogatari: Mayoi Snail, Aniplex announced on Thursday.'

/** An editor that turns the announcement around, or no copy at all, and words anything else in a new way. */
export const editing = (canTurn: boolean) =>
  edit.mockImplementation(
    async (asked: { sentence: string; reasons: string[] }[]) => ({
      ok: true,
      model: 'openai/gpt-oss-20b',
      requests: 1,
      usage: {},
      output: {
        sentences: asked.map(({ sentence, reasons }) => {
          if (canTurn && sentence === NEWS) return TURNED
          return reasons.some((reason) => reason.startsWith('copied'))
            ? sentence
            : sentence.replace(/\.$/, ' too.')
        }),
      },
    })
  )
