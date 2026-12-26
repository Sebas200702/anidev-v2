/**
 * Lines and accessible name of one year sleeve.
 *
 * @module domains/music/components/music-landing/helpers
 */
import type { ThemeYear } from '@music/types'

/** What a sleeve writes; lines without data are absent. */
export interface SleeveView {
  /** Accessible name of the sleeve's link. */
  label: string
  /** `610 themes`. */
  count: string
  title?: string
  artists?: string
  anime?: string
}

/** @returns The text of one year's sleeve. */
export const describeSleeve = ({
  year,
  total,
  lead,
}: ThemeYear): SleeveView => {
  const count = `${total.toLocaleString('en-US')} ${total === 1 ? 'theme' : 'themes'}`
  const label = `${year}, ${count}`
  if (!lead) return { label, count }

  const anime = lead.anime?.title
  return {
    label: `${label}, best-known opening: ${[lead.title, anime].filter(Boolean).join(', ')}`,
    count,
    title: lead.title,
    artists: lead.artists.map(({ name }) => name).join(', ') || undefined,
    anime,
  }
}
