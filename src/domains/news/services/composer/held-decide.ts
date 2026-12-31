/**
 * The decision on a stored draft read again, and the same one with the switch
 * taken as on, for the history.
 *
 * @module domains/news/services/composer/held-decide
 */
import type { Decide, Evidence } from '@news/repositories/news-draft'
import type { NewsDraft } from '@news/types'
import {
  type Doubt,
  type DoubtCode,
  type GateInput,
  newsDoubts,
} from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'
import { graveSentences } from './sensitive'

/** Of the writing, or of the switch as it was: nothing here undoes them. */
const KEPT = new Set<DoubtCode>([
  'unconfirmed',
  'headline',
  'no-entry',
  'auto-off',
  'sources-changed',
  'error',
  'orders',
  'facts-changed',
  'cut',
])

export const sentenceMatter = (
  built: StoryInput,
  draft: NewsDraft,
  texts: string[]
): GateInput['grave'] => {
  const [quote] = graveSentences(built, draft, texts)
  return quote ? { kind: 'sentence', quote } : null
}

interface Held {
  doubts: (Doubt & { shown?: string })[]
  known: Omit<GateInput, keyof Evidence>
  isAuto: boolean
  /** The pages are those of the writing. */
  isSame: boolean
  isChecked: boolean
  /** The grave matter the system would hold it for. */
  graveOfOwn: GateInput['grave']
}

export const heldDecision = ({
  doubts: stored,
  known,
  isAuto,
  isSame,
  isChecked,
  graveOfOwn,
}: Held): { decide: Decide; dry: Decide } => {
  const kept = stored
    .filter(({ code }) => KEPT.has(code))
    .map(({ shown: _, ...doubt }) => doubt)
  const judge = (now: Evidence, isOn: boolean, before: Doubt[]) => {
    const fresh = newsDoubts({
      ...now,
      ...known,
      ...(isOn && { isAutoOn: true, isUnattended: true, grave: graveOfOwn }),
      publishedToday: isAuto && !isOn ? now.publishedToday : 0,
      // Read against today's pages: for a person that is what counts.
      isStillShown: now.isStillShown && (isSame || !(isAuto || isOn)),
    }).filter(({ code }) => !before.some((doubt) => doubt.code === code))
    return [...before, ...fresh]
  }
  return {
    decide: (now) => {
      const before = kept.filter(({ code }) => !(isAuto && code === 'no-entry'))
      const doubts = judge(now, false, before)
      if (doubts.every(({ code }) => code === 'cut')) return []
      return [...doubts, ...(isChecked ? [{ code: 'checked' as const }] : [])]
    },
    dry: (now) => {
      const before = kept.filter(
        ({ code }) => !['auto-off', 'no-entry', 'cut'].includes(code)
      )
      return judge(now, true, before)
    },
  }
}
