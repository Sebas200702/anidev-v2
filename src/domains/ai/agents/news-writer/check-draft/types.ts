/**
 * @module domains/ai/agents/news-writer/check-draft/types
 */
export type DraftWarningKind =
  | 'number'
  | 'date'
  | 'quote'
  | 'name'
  | 'phrase'
  | 'spelling'
  | 'fact-id'
  | 'no-fact'

export interface DraftWarning {
  /** Index in `body`, or the part of the head. */
  paragraph: number | 'headline' | 'standfirst'
  kind: DraftWarningKind
  /** What was found, as written; empty for `no-fact`. */
  text: string
}

export type Finding = Pick<DraftWarning, 'kind' | 'text'>
