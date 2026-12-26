/**
 * Pure grouping and URL helpers for the showcase navigation and index.
 *
 * @module shared/components/showcase/group-entries
 * @remarks
 * No DOM and no Astro: the sidebar, the index and the controls panel all derive
 * their structure here, so it is unit-tested once.
 */
import {
  SHOWCASE_OWNERS,
  SHOWCASE_PATH,
  SHOWCASE_WIDTHS,
  SHOWCASE_WIDTH_PARAM,
} from './constants'
import type { ShowcaseControl, ShowcaseEntry } from './types'

/** One owner and the entries it registered. */
export interface ShowcaseGroup {
  id: string
  label: string
  items: readonly ShowcaseEntry[]
}

/** Controls of one kind, under the heading the board gives them. */
export interface ShowcaseControlGroup {
  label: string
  controls: readonly ShowcaseControl[]
}

const MEDIA_NAME = /(url|image|poster|banner|cover|src)$/i
const TITLE_NAME = /(title|name)$/i

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/** Label, Japanese word and emblem of an owner, known or not. */
export const ownerOf = (id: string) =>
  SHOWCASE_OWNERS.find((owner) => owner.id === id) ?? {
    id,
    label: capitalize(id),
    kanji: undefined,
    emblem: undefined,
  }

/** The entries before and after `slug` in registry order, wrapping around. */
export const neighbours = (entries: readonly ShowcaseEntry[], slug: string) => {
  const index = entries.findIndex((entry) => entry.slug === slug)
  const at = (offset: number) =>
    entries[(index + offset + entries.length) % entries.length] as ShowcaseEntry
  return { previous: at(-1), next: at(1) }
}

/**
 * Groups entries by owner in {@link SHOWCASE_OWNERS} order.
 *
 * @remarks
 * An owner missing from the constant is appended after the known ones instead
 * of vanishing from the catalog, and empty owners are dropped.
 *
 * @example
 * ```typescript
 * groupEntries(entries).map((group) => group.label)
 * ```
 */
export const groupEntries = (
  entries: readonly ShowcaseEntry[]
): ShowcaseGroup[] => {
  const known = SHOWCASE_OWNERS.map((owner) => owner.id as string)
  const ids = new Set([...known, ...entries.map((entry) => entry.owner)])
  return [...ids]
    .map((id) => ({
      id,
      label: ownerOf(id).label,
      items: entries.filter((entry) => entry.owner === id),
    }))
    .filter((group) => group.items.length > 0)
}

/**
 * Splits controls into the words of the component, its numbers and its media.
 *
 * @remarks
 * The first group is "Title" when a title or name is among them, else "Props".
 * Empty groups are dropped and each keeps the declaration order.
 */
export const groupControls = (
  controls: readonly ShowcaseControl[]
): ShowcaseControlGroup[] => {
  const media = controls.filter(
    (item) => item.kind !== 'number' && MEDIA_NAME.test(item.name)
  )
  const numbers = controls.filter((item) => item.kind === 'number')
  const words = controls.filter(
    (item) => !media.includes(item) && !numbers.includes(item)
  )
  const lead = words.some((item) => TITLE_NAME.test(item.name))
  return [
    { label: lead ? 'Title' : 'Props', controls: words },
    { label: 'Numbers', controls: numbers },
    { label: 'Media', controls: media },
  ].filter((group) => group.controls.length > 0)
}

/** The stage width preset in the URL, `desktop` when absent or unknown. */
export const parseWidth = (params: URLSearchParams) => {
  const value = params.getAll(SHOWCASE_WIDTH_PARAM).at(-1)
  return (
    SHOWCASE_WIDTHS.find((width) => width.id === value) ?? SHOWCASE_WIDTHS[2]
  )
}

/**
 * Showcase URL of the current state with some parameters replaced.
 *
 * @param overrides - A `null` value removes the parameter
 */
export const showcaseHref = (
  params: URLSearchParams,
  overrides: Record<string, string | null>
) => {
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(overrides)) {
    if (value === null) next.delete(name)
    else next.set(name, value)
  }
  const query = next.toString()
  return query ? `${SHOWCASE_PATH}?${query}` : SHOWCASE_PATH
}
