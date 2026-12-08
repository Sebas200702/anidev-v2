/**
 * Section derivation for the anime detail page.
 *
 * @module domains/anime/components/anime-details/helpers
 * @remarks
 * One rule decides both whether a section renders and whether the section nav
 * links to it, so the nav never points at a missing anchor (S4: a failed or
 * empty source hides its section).
 */
import { flattenRelations } from '@anime/components/anime-related/helpers'
import type { DetailSection } from '@anime/components/anime-section-nav/types'
import type { DetailSectionInput } from './types'

/**
 * Lists the sections the detail page renders, in page order.
 *
 * @param input - Full details plus the secondary sources (`null` = failed)
 * @returns `{ id, label }` per visible section; ids double as anchor targets
 *
 * @example
 * ```typescript
 * getDetailSections({ full, characters: null, staff, media })
 * // → [{ id: 'overview', … }, { id: 'staff', … }, …]
 * ```
 */
export const getDetailSections = ({
  full,
  characters,
  staff,
  media,
}: DetailSectionInput): DetailSection[] => {
  const { openings, endings } = full.music
  const candidates: [DetailSection, boolean][] = [
    [{ id: 'overview', label: 'Overview' }, full.synopsis.trim() !== ''],
    [{ id: 'characters', label: 'Characters' }, Boolean(characters?.length)],
    [{ id: 'staff', label: 'Staff' }, Boolean(staff?.length)],
    [{ id: 'music', label: 'Music' }, openings.length + endings.length > 0],
    [{ id: 'media', label: 'Media' }, Boolean(media?.length)],
    [
      { id: 'related', label: 'Related' },
      flattenRelations(full.relations).length > 0,
    ],
  ]
  return candidates
    .filter(([, isVisible]) => isVisible)
    .map(([section]) => section)
}
