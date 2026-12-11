/**
 * Prop types for {@link CarouselItem}.
 *
 * @module domains/anime/components/anime-carousel/carousel-item/types
 */
import type {
  CarouselItem as CarouselItemData,
  CarouselTheme,
} from '@anime/types'

/** Props accepted by {@link CarouselItem}. */
export interface CarouselItemProps {
  item: CarouselItemData
  /**
   * What the carousel's slides share (genre, era), shown as the kicker
   * `Popular Romance · 2013–2019`. Defaults to `{}` (`Popular now`).
   */
  theme?: CarouselTheme
  /**
   * Marks the slide painted first: its banner and logo load with high fetch
   * priority. Other slides still load eagerly (so rotating never shows a
   * blank), but at low priority. Defaults to `true` for a standalone slide.
   */
  priority?: boolean
}
