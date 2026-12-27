/**
 * A doubt in plain words.
 *
 * @module domains/news/utils/news-doubts/labels
 */
import type { Doubt, DoubtCode } from './types'

const BY_CODE: Record<DoubtCode, string> = {
  flag: 'A check of the text failed',
  template: 'No model wrote this: it is the plain template',
  type: 'This kind of news always waits for a person',
  'no-entry': 'No catalog entry is surely the subject',
  adult: 'The story links an adult entry',
  language: 'The article is not in English',
  empty: 'The headline or the text is missing',
  'no-artwork': 'There is no artwork to open the article',
  reading: 'The second reading disagrees with the sources',
  'no-reading': 'The second reading could not run',
  'sources-changed': 'Sources or links arrived while it was being written',
  error: 'Something failed while checking it',
  'auto-off': 'Automatic publishing is off',
  'daily-limit': 'The automatic publications of today are used up',
  headline: 'Only the source headline supports this',
  unconfirmed: 'Nobody else confirms the main claim',
  'no-facts': 'Not enough facts: the event could not be read from the sources',
  'facts-changed': 'The facts changed since this was written',
  'read-from': '',
  deceased: 'It names somebody who has died',
  orders: 'A source page holds text that gives orders to an AI',
  unsupported: 'Nothing quoted from the sources stands behind this',
  contact: 'The text holds a link, an e-mail address or a social handle',
}

const BY_KIND: Record<string, string> = {
  'no-facts:brief': 'A brief: the sources give a single sentence of news',
  'reading:date':
    'The date may not mean what the sources say (the announcement, not the premiere?)',
  'reading:name': 'A name may not be the one the sources give',
  'reading:claim': 'A claim may say more than the sources do',
  'headline:date': 'A date only the source headline gives',
  'headline:number': 'A number only the source headline gives',
  'headline:name': 'A name only the source headline gives',
  'flag:number': 'A number is not in the facts',
  'flag:date': 'A date is not in the facts',
  'flag:quote': 'A quote is not in the facts',
  'flag:name': 'A name is not in the facts',
  'flag:phrase': 'A phrase says more than the facts',
  'flag:spelling': 'A spelling looks wrong',
  'flag:fact-id': 'The text cites a fact that does not exist',
  'flag:no-fact': 'A paragraph has no fact behind it',
  'flag:known': 'This was known before and is told as news',
  'flag:source-conflict': 'The sources disagree',
}

export const doubtLabel = ({ code, kind }: Doubt): string =>
  BY_KIND[`${code}:${kind}`] ?? BY_CODE[code]
