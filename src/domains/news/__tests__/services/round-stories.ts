/** The three stories of the first production round, for the composer. */
import { parseReading } from '@ai/agents/news-author/claim-line'
import {
  campDraft,
  courDraft,
  idolDraft,
} from '@news/__tests__/fixtures/round-drafts'
import {
  campPage,
  courPages,
  idolPage,
} from '@news/__tests__/fixtures/round-pages'
import {
  authored,
  authorNewsArticle,
  reading,
  readSourcePages,
  repo,
  state,
} from './gate-fakes'
import {
  partyDraft,
  partyPages,
  partySignals,
  partyWrong,
} from '@news/__tests__/fixtures/party-none'
import { denying } from './reader-fake'

const part = (text: string) => ({ subheading: null, text, factIds: [] })

interface Round {
  facts: object
  pages: object[]
  lines: string[]
  headline: string
  summary: string
  body: string[]
}

const tell = ({ facts, pages, lines, headline, summary, body }: Round) => {
  state.entries = []
  state.facts = { labelled: true, language: 'en', ...facts }
  readSourcePages.mockResolvedValue({ pages, isSuspicious: false })
  const given = authored(parseReading(lines).claims, {
    headline,
    standfirst: summary,
    body: body.map(part),
  })
  const output = { ...given.output, ...parseReading(lines) }
  authorNewsArticle.mockResolvedValue({ ...given, output })
}

const CAMP = [
  'new|premiere|2027-04-01|about=Laid-Back Camp Season 4|S1P2|"the season will premiere on Tokyo MX, AT-X, BS11, and other channels on April 1"',
]
/** Story 203, its summary as the author wrote it. */
export const campStory = (
  summary = `${campDraft.summary} ${campDraft.falseCast}`
) => {
  tell({
    facts: {
      events: ['premiere'],
      eventWork: 'Laid-Back Camp',
      eventSeason: '4',
      dated: ['premiere|2027-04-01|Laid-Back Camp'],
    },
    pages: [campPage],
    lines: CAMP,
    headline: campDraft.headline,
    summary,
    body: campDraft.body,
  })
  reading.mockImplementation(denying(campDraft.streamed))
}

const STREAM =
  'new|streaming|Crunchyroll|about=Mushoku Tensei|S1P3|"Crunchyroll streamed the anime as it aired"'
/** `about`: the work as the author gave it. */
const courOf = (about: string) =>
  `new|premiere|2027-07|about=${about}|S2P2|"Season 3 Cour 2 will premiere in July 2027"`
/** Story 199. `isLost`: no line told its main claim, as it happened. */
export const courStory = (isLost = true, about = 'Mushoku Tensei Season 3') => {
  tell({
    facts: {
      events: ['premiere'],
      eventWork: 'Mushoku Tensei',
      eventSeason: '3',
      eventPart: 'cour 2',
      dated: ['premiere|2027-07|Mushoku Tensei'],
    },
    pages: courPages,
    lines: isLost ? ['lost', STREAM] : [courOf(about), STREAM],
    ...courDraft,
  })
  reading.mockImplementation(
    denying(
      /Tokyo MX and BS11\.$/,
      /as it airs/,
      /North-American/,
      /^The visual novel/,
      /beginning in 2026/,
      /release pattern/
    )
  )
}

/** Story 184: no line told its date, and one told a name of the staff. */
export const partyStory = () => {
  tell({
    facts: {},
    pages: partyPages,
    lines: [
      'lost',
      'new|staff|Hitomi Ikeda|role=color designer|S1P2|"color designer Hitomi Ikeda"',
    ],
    ...partyDraft,
  })
  state.signals = partySignals
  reading.mockImplementation(denying(...partyWrong, partyDraft.summary))
}

/** Story 206. */
export const idolStory = () =>
  tell({
    facts: {
      events: ['music'],
      eventWork: "Everyone's Darling Has a Secret",
      songs: ['Indigo Impulse|promise|ending'],
      dated: ["premiere|2027-04|Everyone's Darling Has a Secret"],
    },
    pages: [idolPage],
    lines: [
      'new|ending_song|promise|about=Everyone\'s Darling Has a Secret;artist=Indigo Impulse|S1P2|"A 90-second preview of the ending theme song "promise" performed by the unit was also released"',
    ],
    ...idolDraft,
  })

export const stored = () => {
  const { title, standfirst, body } = repo.insertDraft.mock.calls[0][1]
  const texts = body.flatMap((block: { type: string; text: string }) =>
    block.type === 'paragraph' ? [block.text] : []
  )
  return { title, standfirst, texts, text: texts.join('\n') }
}
