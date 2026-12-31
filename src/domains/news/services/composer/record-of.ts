/**
 * What the history keeps of a draft: who wrote, reworded and read it, and the
 * evidence of the reading.
 *
 * @module domains/news/services/composer/record-of
 */
import type { NewsDraft } from '@news/types'
import { evidenceOf, type Heard, type SeenPage } from '@news/utils/evidence'
import type { SourcePage } from '@ai/tools'
import type { ReadStory } from './sources'

export const readingRecord = (
  seen: SeenPage[] | undefined,
  asked: SourcePage[],
  draft: Pick<NewsDraft, 'title' | 'standfirst' | 'body'>,
  heard: Heard[] = []
) =>
  seen?.length ? { evidence: evidenceOf({ seen, asked, draft, heard }) } : {}

export const recordOf = (
  { sources }: ReadStory,
  draft: NewsDraft,
  heard: Heard[] = []
) => ({
  models: {
    author: draft.modelName ?? null,
    editor: sources?.ledger?.editors() ?? [],
    checker: [...new Set(heard.map(({ model }) => model))],
  },
  ...readingRecord(sources?.seen, sources?.pages ?? [], draft, heard),
})
