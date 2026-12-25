/**
 * Embed description: the grouped release notes.
 *
 * @module release/discord/description
 */
import type { ReleaseNotes } from '@scripts/release/discord/types'

/** Discord's embed description limit. */
const LIMIT = 4096
/** Entries shown per group before "…and N more". */
const PER_GROUP = 8

const GROUPS: readonly [keyof ReleaseNotes, string][] = [
  ['breaking', '⚠️ Breaking changes'],
  ['features', '✨ New'],
  ['fixes', '🐛 Fixed'],
  ['performance', '⚡ Faster'],
]

const render = (notes: ReleaseNotes, cap: number): string =>
  GROUPS.filter(([key]) => notes[key].length > 0)
    .map(([key, title]) => {
      const lines = notes[key].slice(0, cap).map((entry) => `• ${entry}`)
      const hidden = notes[key].length - lines.length
      if (hidden > 0) lines.push(`…and ${hidden} more`)
      return [`**${title}**`, ...lines].join('\n')
    })
    .join('\n\n')

/** Shows fewer entries per group until the text fits in the limit. */
export const buildDescription = (notes: ReleaseNotes): string => {
  let cap = PER_GROUP
  let text = render(notes, cap)
  while (text.length > LIMIT && cap > 1) {
    cap -= 1
    text = render(notes, cap)
  }
  return text.slice(0, LIMIT)
}
