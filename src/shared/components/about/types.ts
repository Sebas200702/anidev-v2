/**
 * Types of the About page components.
 *
 * @module shared/components/about/types
 */
import type { IconComponent } from '@components/icon'

/** One headline number of the hero. */
export interface AboutStat {
  /** Formatted value (`29,400+`). */
  value: string
  label: string
  href: string
}

/** Catalog sizes the stats are built from. */
export interface AboutCounts {
  anime: number
  manga: number
  music: number
  character: number
}

/** A data source of the strip. */
export interface AboutSource {
  name: string
  href: string
  provides: string
  /** Notice the source's terms require next to its name. */
  notice?: string
}

/** A principle of the row. */
export interface AboutPrinciple {
  title: string
  text: string
  icon: IconComponent
}

/** A creator card. */
export interface AboutCreator {
  name: string
  handle: string
  role: string
  initials: string
}

/** Props of {@link AboutHero}. */
export interface AboutHeroProps {
  stats: readonly AboutStat[]
}

/** Props of {@link AboutFeature}. */
export interface AboutFeatureProps {
  headingId: string
  kicker: string
  title: string
  /** Japanese name drawn faint behind the title. */
  kanji: string
  text: string
  points: readonly string[]
  /** Where the block's call to action goes. */
  href: string
  cta: string
  /** Puts the visual on the left from `lg` up. */
  reverse?: boolean
}

/** A real title the mock screens are drawn with. */
export interface AboutMockTitle {
  title: string
  imageUrl: string
  smallImageUrl: string
  /** `TV · 2023 · 12 eps`. */
  meta?: string
}

/** Props of {@link AboutPlayerMock} and {@link AboutPartyMock}. */
export interface AboutMockProps {
  anime: AboutMockTitle
}

/** Props of {@link AboutListMock}. */
export interface AboutListMockProps {
  items: readonly AboutMockTitle[]
}
