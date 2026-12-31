/**
 * @module domains/news/services/composer/types
 */
import type { NewsWriterInput, Reading } from '@ai/agents'
import type { NewsCheckFlag } from '@news/types'

export type ComposeSkipReason =
  | 'not-found'
  /** Another call is writing this story. */
  | 'busy'
  /** The story has an article; use `recomposeStory` for a machine draft. */
  | 'exists'
  /** Published, discarded, approved or edited by a person. */
  | 'not-replaceable'
  /** No signal carries anything to write from. */
  | 'no-facts'
  | 'too-few-facts'
  /** A model failed on its pages: it is asked again after a while. */
  | 'waiting'
  /** Recompose only: no model answered, the model draft is kept. */
  | 'no-model'
  /** The draft changed while it was being written. */
  | 'changed'

export type ComposeResult = {
  storyId: number
  /** The AI quotas ran out on this call. */
  quotaExhausted: boolean
} & (
  | {
      status: 'stored'
      /** It had no doubt and is on the site. */
      isPublished: boolean
      articleId: number
      slug: string
      composedBy: 'model' | 'template'
      checkFlags: NewsCheckFlag[]
      /** Stored for a person without facts to write from; no model. */
      needsFacts?: true
    }
  | {
      status: 'skipped'
      reason: ComposeSkipReason
      /** Claim lines the author wrote and no code could read: counts only. */
      dropped?: Reading['dropped']
    }
)

/** Held drafts judged again, and those of them that published. */
export interface RecheckRun {
  checked: number
  published: number
}

export interface ComposeRun {
  results: ComposeResult[]
  stopped: 'quota' | null
  rechecks?: RecheckRun
}

export interface ComposePreview {
  storyId: number
  /** `null` when the story has nothing to write from. */
  input: NewsWriterInput | null
}
