/**
 * A doubt in plain words: what is wrong and what to do about it.
 *
 * @module domains/news/utils/news-doubts/labels
 */
import type { Doubt, DoubtCode } from './types'

const BY_CODE: Record<DoubtCode, string> = {
  flag: 'A check of the text failed. Compare it with the sources',
  template: 'This is only a basic summary. Rewrite it or complete it by hand',
  type: 'News of this kind is never published automatically. Read all of it',
  'no-entry': 'Confirm which catalog entry this is about, with Choose entry',
  adult:
    'The story links an adult entry, so it cannot be published. Discard it',
  language: 'The article is not in English. Rewrite it in English',
  empty: 'The headline, the summary or the text is missing. Write it',
  'no-artwork': 'No opening image. Choose one if the entry has artwork',
  reading: 'A second check disagrees with the sources. Compare and correct it',
  'no-reading': 'Nobody has checked it yet. Read it against the sources',
  checked: 'Both checks agree with the sources',
  'sources-changed': 'New sources arrived while it was written. Check them',
  error: 'The automatic checks failed. Check the whole text yourself',
  'auto-off': 'Automatic publishing is off, so it waits for you',
  'daily-limit':
    'The automatic publications of today are used up, so it waits for you',
  headline: 'Only a source headline supports this. Check the source page',
  unconfirmed: 'Main fact not verified. Check it on a source before publishing',
  'no-facts':
    'The sources give too little to write this. Write it from them, or discard it',
  'facts-changed':
    'The facts changed since this was written. Check it, or use Rewrite with AI',
  'read-from': '',
  cut: 'Some sentences were cut from this draft. The rest reads without them',
  deceased: 'It names somebody who has died',
  orders:
    'A source page holds text that gives orders to an AI. Check the text with care',
  unsupported: 'Check this sentence against the sources',
  contact: 'The text holds a link, an e-mail or a social handle. Remove it',
}

const BY_KIND: Record<string, string> = {
  'type:death': 'Not published: the story is about a death. Confirm it',
  'type:health':
    'Not published: the story is about the health of somebody. Confirm it',
  'type:crime':
    'Not published: the story is about a crime or an accusation. Confirm it',
  'type:person':
    'Not published: the story is about the life of a real person. Confirm it',
  'type:sentence':
    'Not published: a sentence tells something grave of somebody. Confirm it or cut it',
  'no-facts:brief': 'A brief: the sources give one sentence of news. Check it',
  'reading:date':
    'The date may mean something else in the sources (the announcement, not the premiere?). Check it',
  'reading:name': 'A name may differ from the sources. Check it',
  'reading:claim': 'This may say more than the sources do. Check it or cut it',
  'unconfirmed:found':
    'The headline is on the source page, but the claim behind it was not verified on its own',
  'unsupported:unchecked': 'Not checked: you changed this text',
  'unsupported:unread':
    'The second check could not settle this sentence. Compare it with the source',
  'unsupported:absent':
    'A name, number, date or event here is not on the source page. Check it',
  'unsupported:person':
    'No line of the source gives this to that person. Check who does what',
  'unsupported:date':
    'The source gives this date for something else. Check what happens then',
  'unsupported:denied': 'The source seems to say the contrary. Check it',
  'unsupported:hedge':
    'The source only plans this, or has it from somebody. Check the wording',
  'unsupported:grave':
    'It tells of a death, health, conduct or a break. Check it on the source',
  'unsupported:time': 'The time may not be the one of the source. Check it',
  'unsupported:found-absent':
    'On the source page, with a word or number that is not there. A quick look is enough',
  'unsupported:found-person':
    'On the source page. Only a check of who does what is left',
  'unsupported:found-date':
    'On the source page. Only a check of the date is left',
  'unsupported:found-denied':
    'On the source page. Check that it does not say the contrary',
  'unsupported:found-hedge':
    'On the source page, as a plan or as told by somebody. Check the wording',
  'unsupported:found-grave':
    'On the source page. It tells of something delicate, so read it once',
  'unsupported:found-time':
    'On the source page. Only a check of the time is left',
  'unsupported:found-known':
    'On the source page. Our catalog already had it, so check it is not told as new',
  'headline:date': 'A date only a source headline gives. Check it',
  'headline:number': 'A number only a source headline gives. Check it',
  'headline:name': 'A name only a source headline gives. Check it',
  'flag:number': 'Number not found in the reported facts. Check it',
  'flag:date': 'Date not found in the reported facts. Check it',
  'flag:quote': 'Quote not found in the reported facts. Check it',
  'flag:name': 'Name not found in the reported facts. Check it',
  'flag:phrase': 'These words say more than the facts. Soften or cut them',
  'flag:spelling': 'A spelling looks wrong. Check it',
  'flag:fact-id': 'The text cites a fact that does not exist. Remove it',
  'flag:no-fact': 'A paragraph has no fact behind it. Check it or cut it',
  'flag:known': 'Old news told as new. Reword or cut it',
  'flag:copied':
    'Copied word for word from the source page. Say it in your own words',
  'flag:time':
    'It counts time from the day of the source ("today", "next week"). Give the date',
  'flag:speech': 'Somebody speaks here in the first person. Say who, or cut it',
  'flag:leans':
    'It points at a sentence that was removed. Check that it still makes sense',
  'flag:filler': 'It tells nothing. Cut it',
  'flag:source-conflict': 'The sources disagree. Check which one the text uses',
}

export const doubtLabel = ({ code, kind }: Doubt): string =>
  BY_KIND[`${code}:${kind}`] ?? BY_CODE[code]

const NOT_CHECKED =
  'The source page could not be checked automatically. Open a source and confirm it.'

/** Stored reasons written for us, in the words an editor reads. */
const REWORDED: Record<string, string> = {
  'No model could read the news on its source page': NOT_CHECKED,
  'No model confirmed it on a source page': NOT_CHECKED,
  'No main claim was verified':
    'The source page did not confirm the main fact. Open a source and check it.',
}

/** The names the gate wrote before its note about people who died. */
export const deceasedNames = ({ code, detail }: Doubt): string[] => {
  const names =
    code === 'deceased' && /^(.+?): the sources say/.exec(detail ?? '')
  return names ? names[1].split(', ') : []
}

const PICKED = /^Chosen among the candidates, to be confirmed: (.+)$/

export const doubtDetail = (doubt: Doubt): string | undefined => {
  const { detail } = doubt
  if (!detail) return undefined
  if (deceasedNames(doubt).length > 0) {
    return 'Check how the text names them and who has the role now'
  }
  const picked = PICKED.exec(detail)?.[1]
  if (picked) {
    return `Our pick is ${picked}. Confirm it with Choose entry, or pick another.`
  }
  return REWORDED[detail] ?? detail
}
