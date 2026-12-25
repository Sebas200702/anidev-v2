/**
 * Version banner, drawn by the Open Graph card engine.
 *
 * @module release/discord/banner
 * @remarks The `brand` card (logo tile on the left) with the counts as chips.
 * Imports leaf modules only: the `og-image` barrel reaches the database and
 * `@config/env`, which do not exist in CI.
 */
import { renderOgImage } from '@seo/services/og-image/render'
import { columnBox } from '@seo/services/og-image/template/column'
import { countChips } from '@scripts/release/discord/chips'
import type { OgCard } from '@seo/services/og-image/types'
import type { Release, ReleaseNotes } from '@scripts/release/discord/types'

const longDate = (iso: string): string =>
  new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(iso))

/** Width of the chip row: the text column of the `brand` card. */
const CHIPS_WIDTH = columnBox({ shape: 'brand' } as OgCard).width

/** Card data of the banner; groups without entries get no chip. */
export const bannerCard = (release: Release, notes: ReleaseNotes): OgCard => ({
  section: 'default',
  kicker: 'New release',
  title: release.tagName,
  subtitle: longDate(release.publishedAt),
  facts: [],
  genres: countChips(notes, CHIPS_WIDTH),
  poster: null,
  shape: 'brand',
})

/** 1200x630 PNG of the card. */
export const renderBanner = (card: OgCard): Promise<Buffer> =>
  renderOgImage(card)
