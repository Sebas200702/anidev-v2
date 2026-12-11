/**
 * Prop types for the shared {@link MediaPlaceholder} component.
 *
 * @module shared/components/media-placeholder/types
 */
import type { MediaPlaceholderKind } from '@utils/media-placeholder'

/**
 * Props accepted by {@link MediaPlaceholder}.
 *
 * @remarks
 * - `kind` picks the entity's plate (`anime-poster`, `character-portrait`, …).
 * - `small` serves the small tier (flat tone, bigger glyph) for slots under
 *   80px on the short side, where the hatch would moiré.
 * - `class` sizes and shapes the plate; it fills its box by default
 *   (`absolute inset-0`).
 */
export interface MediaPlaceholderProps {
  kind: MediaPlaceholderKind
  small?: boolean
  class?: string
}
