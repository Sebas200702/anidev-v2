/**
 * Parser of a conventional-changelog GitHub Release body.
 *
 * @module release/discord/notes
 * @remarks Only the sections users care about are kept; docs, chores, CI and
 * the rest are dropped.
 */
import type { ReleaseNotes } from '@scripts/release/discord/types'
import { cleanEntry } from '@scripts/release/discord/entry'

const SECTIONS: readonly [RegExp, keyof ReleaseNotes][] = [
  [/BREAKING CHANGES?/i, 'breaking'],
  [/^Features$/i, 'features'],
  [/^Bug Fixes$/i, 'fixes'],
  [/^Performance Improvements$/i, 'performance'],
]

const sectionOf = (heading: string): keyof ReleaseNotes | undefined =>
  SECTIONS.find(([pattern]) => pattern.test(heading.trim()))?.[1]

/** Raw entries per section; wrapped lines join the entry above them. */
const collect = (body: string): ReleaseNotes => {
  const notes: ReleaseNotes = {
    breaking: [],
    features: [],
    fixes: [],
    performance: [],
  }
  let section: keyof ReleaseNotes | undefined
  let open = false
  for (const line of body.split(/\r?\n/)) {
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    if (heading) {
      section = sectionOf(heading[1]?.replace('⚠', '') ?? '')
      open = false
      continue
    }
    if (!section || !line.trim()) continue
    const list = notes[section]
    const bullet = /^[*-]\s+(.*)$/.exec(line)
    if (bullet) {
      list.push(bullet[1] ?? '')
      open = true
    } else if (open) {
      list.push(`${list.pop()} ${line.trim().replace(/^[*-]\s+/, '')}`)
    }
  }
  return notes
}

/** Parses the Release body into its user-facing groups. */
export const parseReleaseNotes = (body: string): ReleaseNotes => {
  const raw = collect(body)
  return {
    breaking: raw.breaking.map(cleanEntry),
    features: raw.features.map(cleanEntry),
    fixes: raw.fixes.map(cleanEntry),
    performance: raw.performance.map(cleanEntry),
  }
}
