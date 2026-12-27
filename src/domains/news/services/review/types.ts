/**
 * @module domains/news/services/review/types
 */
import type { PurgeResult } from '@lib/cloudflare/purge'

export type ReviewRefusal =
  | 'not-found'
  /** The draft changed since the version the editor was working on. */
  | 'stale'
  /** The action does not apply to the article's status. */
  | 'status'
  | 'confirm-warnings'
  | 'confirm-overwrite'
  | 'entry'
  | 'artwork'
  | 'language'
  | 'adult'
  | 'empty'
  | 'not-written'

export type ReviewResult =
  | {
      ok: true
      /** Set when a public page changed. */
      purge?: PurgeResult
      /** Of the article, after a change of status. */
      version?: string
      /** Drafts stored by a rewrite. */
      written?: number
      /** No model answered the rewrite: the text is the plain template. */
      isPlain?: true
    }
  | { ok: false; reason: ReviewRefusal; message: string; warnings?: number }
