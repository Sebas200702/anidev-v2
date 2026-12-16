/**
 * Types of the long-form content blocks rendered by {@link Prose}.
 *
 * @module shared/components/prose/types
 * @remarks
 * Text fields use a tiny inline markup parsed by `parseInline`:
 * `[label](href)`, `` `code` `` and `**bold**`. Nothing else is interpreted, so
 * content modules stay plain, typed data.
 */

/** A question with its answer (inline markup allowed in both). */
export interface FaqItem {
  question: string
  answer: string
}

/** One contact channel rendered as a card. */
export interface ContactCardProps {
  title: string
  description: string
  /** Visible link text, e.g. the address or handle. */
  label: string
  href: string
  /** Opens in a new tab with `rel="noopener noreferrer"`. */
  external?: boolean
}

/** One block of a content section. */
export type ContentBlock =
  | { type: 'p'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'list'; items: readonly string[]; ordered?: boolean }
  | { type: 'code'; code: string; label?: string }
  | { type: 'note'; text: string }
  | {
      type: 'table'
      caption: string
      head: readonly string[]
      rows: readonly (readonly string[])[]
    }
  | { type: 'faq'; items: readonly FaqItem[] }
  | { type: 'cards'; items: readonly ContactCardProps[] }

/** A titled group of blocks; becomes one table-of-contents entry. */
export interface ContentSection {
  /** Anchor id; kebab-case, unique within the page. */
  id: string
  title: string
  /** Japanese name drawn faint behind the heading. */
  kanji?: string
  blocks: readonly ContentBlock[]
}
