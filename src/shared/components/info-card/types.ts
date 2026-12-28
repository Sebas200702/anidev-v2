/**
 * Model of the information card: titled groups made of blocks.
 *
 * @module shared/components/info-card/types
 */

/** A word of a list; with `href` it is a link. */
export interface InfoWord {
  name: string
  href?: string
  /** Opens in a new tab. */
  external?: boolean
}

/** One label and value. */
export interface InfoFact {
  label: string
  value: string
  /** Renders the value as a link. */
  href?: string
  lang?: string
}

/** A linked (or plain) row with art: a work, a person, a company. */
export interface InfoItem {
  title: string
  meta?: string
  href?: string
  imageUrl?: string
  /** `true` when the art is a logo, drawn over its initials. */
  isLogo?: boolean
}

export type InfoBlock =
  | { kind: 'figure'; value: string; caption: string }
  | { kind: 'stats'; stats: InfoFact[] }
  | { kind: 'cards'; cards: InfoItem[] }
  | { kind: 'facts'; facts: InfoFact[] }
  | {
      kind: 'words'
      /** Small heading of the list inside its group. */
      label?: string
      words: InfoWord[]
      /** Words past this many sit behind "Show all". */
      shown?: number
    }

/** One part of the card, between two rules. */
export interface InfoGroup {
  title?: string
  blocks: InfoBlock[]
}
