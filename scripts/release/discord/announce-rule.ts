/**
 * Which releases are announced.
 *
 * @module release/discord/announce-rule
 */
import type { ReleaseNotes } from '@scripts/release/discord/types'

/** Only releases with at least one feature or breaking change. */
export const isAnnounceable = (notes: ReleaseNotes): boolean =>
  notes.features.length > 0 || notes.breaking.length > 0
