/**
 * @module domains/news/services/composer/save
 */
import {
  type ExistingArticle,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import type { Mode } from './blocker'
import type { prepare } from './gate'

/** @returns `null` when somebody else stored or changed the draft first */
export const save = (
  storyId: number,
  previous: ExistingArticle | null,
  { draft, decide, options }: Awaited<ReturnType<typeof prepare>>,
  mode: Mode
) =>
  previous
    ? newsDraftRepository.replaceDraft(
        storyId,
        previous,
        draft,
        mode === 'overwrite',
        decide,
        options
      )
    : newsDraftRepository.insertDraft(storyId, draft, decide, options)
