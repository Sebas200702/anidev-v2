/**
 * Prop types of the shared person card.
 *
 * @module shared/components/portrait-card/types
 */
import type { MediaPlaceholderKind } from '@utils/media-placeholder'

export interface PortraitCardProps {
  name: string
  /** `sm` keeps the name at 14px (search catalogs, music landing). */
  nameSize?: 'sm' | 'md'
  href?: string
  /** Accessible name of the link when the card text is not enough. */
  label?: string
  imageUrl?: string | null
  /** Plate drawn without a portrait. */
  placeholder?: MediaPlaceholderKind
  /** Accent badge over the name (`Main`, `Staff`). */
  badge?: string | null
  /** Small label of the footer (`Japanese`). */
  footerLabel?: string
  /** Footer line (voice actor, or one fact). */
  footerText?: string | null
  /** Portrait pinned over the footer (the voice actor). */
  cornerImageUrl?: string | null
}
