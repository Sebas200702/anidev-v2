/**
 * Props contract of the order path.
 *
 * @module shared/components/order-path/types
 */

/** One title of the path. */
export interface OrderPathEntry {
  position: number
  /** Node text when it is not the plain position (`01`). */
  label?: string
  href: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  imageUrl: string
  /** `Manga · 2004 · 24 vol`. */
  meta: string
  isCurrent: boolean
}

/** Cover shape of the path: a portrait poster or a square record sleeve. */
export type OrderPathShape = 'poster' | 'disc'

/** A component drawn under one node, with its props. */
export interface OrderStepCard {
  // eslint-disable-next-line typescript/no-explicit-any -- each component has its own props
  component: (props: any) => unknown
  props: Record<string, unknown>
}

/** Another card under the nodes: the component and each entry's props. */
export interface OrderPathCard {
  component: OrderStepCard['component']
  props: (entry: OrderPathEntry) => Record<string, unknown>
}

/** Props of {@link OrderPath}. */
export interface OrderPathProps {
  headingId: string
  title: string
  kanji: string
  /** Order named beside the position, e.g. `publication order`. */
  orderName?: string
  /** Replaces the computed "You're on N of M" line. */
  note?: string
  /** `title` sets the note beside the title, `tools` at the right end. */
  notePlacement?: 'title' | 'tools'
  /** Tag of the current title. */
  nowLabel?: string
  shape?: OrderPathShape
  /** Draws the covers as volumes with a lettered spine (printed works). */
  volume?: boolean
  /** `lg` under a player. */
  size?: 'md' | 'lg'
  /** `player` draws the episode player board: 46px arrows, plain note. */
  appearance?: 'player'
  viewAllHref?: string
  viewAllLabel?: string
  /** Replaces the cover and text of every entry. */
  card?: OrderPathCard
  entries: OrderPathEntry[]
}
