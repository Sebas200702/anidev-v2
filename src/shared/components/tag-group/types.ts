/**
 * Types of the tag group.
 *
 * @module shared/components/tag-group/types
 */
import type { EntityTagItem } from '@components/entity-page/types'

/** Props of {@link TagGroup}. */
export interface TagGroupProps {
  /** Section id, also used to derive the heading id. */
  id: string
  title: string
  /** Japanese name of the taxonomy. */
  kanji?: string
  tags: EntityTagItem[]
}
