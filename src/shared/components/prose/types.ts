/**
 * Types of the long-form content blocks rendered by {@link Prose}.
 *
 * @module shared/components/prose/types
 * @remarks
 * Text fields use a tiny inline markup parsed by `parseInline`:
 * `[label](href)`, `` `code` `` and `**bold**`. Nothing else is interpreted, so
 * content modules stay plain, typed data.
 */
import type { PixelEmblemName } from '@components/pixel-emblem'
import type { IconComponent } from '@components/icon'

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
  /** Tabler icon drawn in the card's badge. */
  icon?: IconComponent
}

/** One point of an "at a glance" summary grid. */
export interface SummaryItem {
  icon: IconComponent
  title: string
  text: string
}

/** A checklist entry: plain text is a check, `alert` marks a warning. */
export type ChecklistItem = string | { text: string; alert: true }

/** Decorative illustration keys usable inside a section. */
export type IllustrationName = 'expect'

/** One block of a content section. */
export type ContentBlock =
  | { type: 'p'; text: string }
  | { type: 'h3'; text: string }
  | {
      type: 'list'
      items: readonly string[]
      ordered?: boolean
      /** One leading icon per item (same order); drops the bullet marker. */
      icons?: readonly IconComponent[]
    }
  | { type: 'code'; code: string; label?: string }
  | { type: 'note'; text: string }
  | {
      type: 'table'
      caption: string
      head: readonly string[]
      rows: readonly (readonly string[])[]
      /** One leading icon per row (same order), drawn in the first cell. */
      icons?: readonly IconComponent[]
    }
  | { type: 'faq'; items: readonly FaqItem[]; icon?: IconComponent }
  | { type: 'cards'; items: readonly ContactCardProps[] }
  | { type: 'summary'; items: readonly SummaryItem[] }
  | { type: 'checklist'; items: readonly ChecklistItem[] }
  | { type: 'illustrated'; art: IllustrationName; text: string }

/** A titled group of blocks; becomes one table-of-contents entry. */
export interface ContentSection {
  /** Anchor id; kebab-case, unique within the page. */
  id: string
  title: string
  /** Japanese name drawn faint behind the heading. */
  kanji?: string
  /** Icon shown on the FAQ category navigation. */
  icon?: IconComponent
  /** Draws the pixel heading with this emblem instead of the icon tile. */
  emblem?: PixelEmblemName
  blocks: readonly ContentBlock[]
}
