/**
 * Shapes shared by the Open Graph card pipeline.
 *
 * @module domains/seo/services/og-image/types
 */
import type { OgSection } from '@seo/constants/og-image'

/**
 * Frame of the art panel: `portrait` (posters, portraits), `square`
 * (covers), `logo` (contained on a raised panel), `brand` (the AniDev mark).
 */
export type OgShape = 'portrait' | 'square' | 'logo' | 'brand'

/** Everything the template needs to draw one card. */
export interface OgCard {
  section: OgSection | 'default'
  /** Uppercase kicker, e.g. `ANIME · CHARACTERS & VOICE ACTORS`. */
  kicker: string
  title: string
  /** Short facts joined with a separator, e.g. `TV`, `1998`, `26 episodes`. */
  facts: readonly string[]
  /** Tab label; set only on tab cards (drawn as a chip). */
  tabLabel?: string
  /** Data URI of the art, already cropped to the panel; `null` draws a monogram. */
  poster: string | null
  shape: OgShape
  /** Darkened, blurred copy of the art used as background texture. */
  backdrop?: string | null
  /** Up to three genre chips (anime, manga). */
  genres?: readonly string[]
  /** Score for the starburst badge, already formatted (`8.75`). */
  score?: string
  /** Tab-specific detail (avatars, big numeral, record). */
  extra?: OgExtra
}

/** Tab-specific detail of a card; each one degrades to nothing. */
export type OgExtra =
  | { kind: 'avatars'; images: readonly string[]; label: string }
  | { kind: 'numeral'; value: string; label: string }
  | { kind: 'disc'; value: string; label: string }

/** Hooks of the card service. */
export interface OgImageHooks {
  /** Called once when a card has to be rendered (spend the miss budget). */
  onCacheMiss?: () => Promise<void>
}
