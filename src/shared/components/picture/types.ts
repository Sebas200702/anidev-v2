/**
 * Prop types for the shared {@link Picture} component.
 *
 * @module shared/components/picture/types
 */

/**
 * Props accepted by {@link Picture}.
 *
 * @remarks
 * - `smallImageUrl` doubles as the LQIP placeholder; pass the same URL as
 *   `imageUrl` to skip the blur-up layer.
 * - `isBanner` marks the LCP image: eager loading, high fetch priority and
 *   explicit 1920×1080 intrinsics.
 * - `sizing: 'intrinsic'` keeps the image's own height (logos); the default
 *   `'fill'` covers the figure.
 * - `fit` sets how the image and its blurred placeholder fill the figure
 *   (`object-*` classes, default `object-cover object-center`); transparent
 *   art (clear art, logos) passes e.g. `object-contain object-bottom` so it
 *   is never cropped.
 * - `loading` / `fetchPriority` override the `isBanner` defaults, e.g. to
 *   keep a carousel's hidden slides eager but low priority.
 * - `placeholder` sets the hatch plate shown while loading or after an error
 *   (a `/placeholders/*.svg` URL); `/media` images derive it from their entity
 *   and type, and `false` turns it off.
 * - `sizes` (the slot's rendered width, as the `<img sizes>` attribute) turns
 *   a `/media` image responsive: `srcset` lists one copy per `widths`
 *   candidate (default {@link MEDIA_SRCSET_WIDTHS}). Cap `widths` at the
 *   source's own width so no candidate asks for upscaled pixels.
 * - `hideOnError` collapses the figure (plate included) when the image
 *   fails, for optional art such as title logos whose text sits nearby.
 * - `isTitleLogo` asks `/media` for the variant that reads on the visitor's
 *   theme (`Astro.locals.themeMode` when set) and emits `data-title-logo`,
 *   `data-dark-src`, `data-light-src` (plus `data-*-srcset` when responsive)
 *   so cached HTML can swap to the light variant on the client.
 */
export interface PictureProps {
  imageStyles?: string
  smallImageUrl?: string
  imageUrl: string
  alt: string
  isBanner?: boolean
  width?: number
  height?: number
  aspectRatio?: string
  sizing?: 'fill' | 'intrinsic'
  fit?: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
  placeholder?: string | false
  sizes?: string
  widths?: readonly number[]
  hideOnError?: boolean
  isTitleLogo?: boolean
}
