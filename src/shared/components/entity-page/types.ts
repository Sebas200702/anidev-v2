/**
 * Types of the shared entity-page layout.
 *
 * @module shared/components/entity-page/types
 */
import type { TablerIcon } from '@tabler/icons-react'

/** Shape of the hero image: cover art, portrait, round avatar or logo. */
export type EntityImageShape = 'poster' | 'portrait' | 'logo' | 'logo-art'

/** Headline figure shown in the hero's corner box. */
export interface EntityStat {
  label: string
  value: string
  /** Small caption under the value (`#1 RANKED`, `23 anime`). */
  note?: string
  /** Draws a star before the value (scores). */
  isScore?: boolean
}

/** One tab of the entity page; every tab is a real link. */
export interface EntityTab {
  id: string
  label: string
  href: string
  /** Decorative glyph drawn before the label. */
  Icon?: TablerIcon
  /** Item count shown after the label. */
  count?: number
}

/** One label and value of an entity's information card. */
export interface EntityInfoRow {
  label: string
  value: string
  /** Renders the value as a link. */
  href?: string
}

/** One linked tag of a taxonomy group. */
export interface EntityTagItem {
  name: string
  href?: string
  /** Works under the tag, drawn at its end. */
  count?: number
}

/** One bar of {@link ColumnChart}. */
export interface EntityBar {
  label: string
  value: number
}

/** Props of the hero block. */
export interface EntityHeroProps {
  title: string
  /** English title variant for the user's title language preference (`data-title-en`). */
  titleEnglish?: string | null
  /** Japanese title variant for the user's title language preference (`data-title-ja`). */
  titleJapanese?: string | null
  /** Mono line above the title (`Manga · 1989 · Publishing`). */
  kicker?: string
  /** Line under the title (native name, birth date…). */
  subtitle?: string
  /** `lang` of the subtitle when it is not English (`ja`). */
  subtitleLang?: string
  /** Hero image; a tonal plate of the same shape without it. */
  imageUrl?: string
  smallImageUrl?: string
  /** Alt text of the hero image; defaults to `title`. Pass `""` only for a purely decorative image. */
  imageAlt?: string
  imageShape?: EntityImageShape
  /** Person or group name: their initials stand in for a missing image. */
  initials?: string
  /** Text plate drawn instead of the hero image (a magazine without logo). */
  plate?: { native?: string | null; name: string }
  /** Drawn in place of an `imageUrl` that fails to load. */
  imageFallback?: {
    imageUrl?: string
    imageShape?: EntityImageShape
    plate?: { native?: string | null; name: string }
  }
  /** Banner behind the hero; a brand-tinted plate without it. Only pass a URL of an image that exists. */
  backdropUrl?: string
  stat?: EntityStat
}

/** Props of the full page layout. */
export interface EntityPageProps extends EntityHeroProps {
  tabs: EntityTab[]
  activeTab: string
  /** The `lead` slot has content: phones draw the card right after it. */
  hasLead?: boolean
  /** Accessible name of the tab bar and the aside. */
  label: string
}
