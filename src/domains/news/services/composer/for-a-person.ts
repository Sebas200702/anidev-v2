/**
 * Drafts a person decides on whatever two readers would say: reading them would
 * only spend requests. The reviewer still may, with "Check changes".
 *
 * @module domains/news/services/composer/for-a-person
 */
import type { DueDraft } from '@news/repositories/news-draft'
import { type GateInput, typeDoubts } from '@news/utils/news-doubts'
import { isAutoOn } from './auto'

type Known = Pick<GateInput, 'type' | 'events' | 'grave' | 'isSuspicious'> & {
  isUnattended: boolean
  isConfirmed: boolean
}

export const isForAPerson = ({ isUnattended, isConfirmed, ...known }: Known) =>
  typeDoubts(known).length > 0 ||
  !!known.isSuspicious ||
  (isUnattended && !isConfirmed)

/** The same, of a stored draft nobody touched. */
export const isLeftUnread = ({ doubts, isUntouched, writer }: DueDraft) =>
  writer === 'model' &&
  isUntouched !== false &&
  !doubts.some(({ kind }) => kind === 'unchecked') &&
  doubts.some(
    ({ code, kind }) =>
      (code === 'type' && kind !== 'sentence') ||
      code === 'orders' ||
      (code === 'unconfirmed' && isAutoOn())
  )
