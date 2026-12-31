/** Stories that cost the most: two authors, edits, and readers that object. */
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  page,
  readSourcePages,
  reading,
} from './gate-fakes'
import { denying } from './reader-fake'
import { part } from './request-stories'

const HEADLINE = 'Sousou no Frieren has a date'
const COPIES = [
  'On October 2 the show returns to television screens across the whole country.',
  'The staff said fans should look forward to seeing the journey continue again.',
  'A visual was released that shows the heroes walking through a snowy forest.',
  'A second trailer was shown to the audience at the end of the event.',
]
const WHO = 'Keiichiro Saito is the director of Sousou no Frieren.'
const LIE = 'The show will premiere in Fall 2019 on television.'
/** Time counted from today, which code cannot take out by itself. */
const SOON = 'A special event for the show is coming soon.'
const OWN = [
  WHO,
  'The new season keeps the elf mage at its center.',
  'Viewers of the earlier episodes will meet the same party of travelers.',
  'The broadcast follows a journey that started many years ago.',
]

const writes = (first: string[], second: string[]) => {
  const paragraphs = [...page.paragraphs, ...COPIES]
  readSourcePages.mockResolvedValue({
    pages: [{ ...page, paragraphs }],
    isSuspicious: false,
  })
  const by = (model: string, sentences: string[]) => ({
    ...authored([claim, director], {
      headline: HEADLINE,
      standfirst: '',
      body: [part(sentences.join(' '))],
    }),
    model,
  })
  authorNewsArticle
    .mockResolvedValueOnce(by('openai/gpt-oss-120b', first))
    .mockResolvedValue(by('gemini-3.5-flash-lite', second))
}

/** Two authors with little that is true, and a copy no editor turns around. */
export const worstStory = () => {
  writes([COPIES[0], LIE], [COPIES[0], WHO])
  reading.mockImplementation(denying(WHO))
}

/** A copied article, then one to edit whose headline the readers reject. */
export const rewrittenStory = () => {
  writes([WHO, ...COPIES], [...OWN, SOON])
  reading.mockImplementation(denying(HEADLINE))
}
