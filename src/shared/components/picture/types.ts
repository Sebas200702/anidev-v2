/**
 * Prop types for the shared {@link Picture} component.
 *
 * @module shared/components/picture/types
 */

/** Extra attributes forwarded to the `<img>`; `true` is an empty attribute. */
export type PictureImgAttrs = Record<string, string | boolean | undefined>

/**
 * Props accepted by the Astro and React `Picture`.
 *
 * @remarks
 * - `initials` names the person or group: without a picture, or with one
 *   that fails, their initials are drawn instead of the hatch plate. An empty
 *   `imageUrl` then requests nothing.
 * - `smallImageUrl` is accepted for signature parity and not rendered.
 * - `isBanner` marks the LCP image: eager loading, high fetch priority and
 *   explicit 1920×1080 intrinsics.
 * - `sizing`: `'fill'` (default) covers the figure, `'intrinsic'` keeps the
 *   image's own height (logos), `'natural'` keeps its natural width at the
 *   figure's height (`h-full w-auto`), `'none'` adds no size classes (the
 *   caller sizes the image through `imgStyles`).
 * - `fit` sets how the image fills the figure (`object-*` classes).
 * - `loading` / `fetchPriority` override the `isBanner` defaults.
 * - `placeholder` sets the hatch plate (a `/placeholders/*.svg` URL);
 *   `/media` images derive it, and `false` turns it off.
 * - `sizes` turns a `/media` image responsive: `srcset` lists one copy per
 *   `widths` candidate (default `MEDIA_SRCSET_WIDTHS`).
 * - `hideOnError` collapses the figure when the image fails.
 * - `isTitleLogo` asks `/media` for the variant that reads on the theme and
 *   emits the `data-title-logo` / `data-*-src(set)` hooks.
 * - `optimize: false` uses `imageUrl` as is (external avatars, static art):
 *   no `/media` rewrite, `srcset`, light source or derived plate.
 * - `referrerPolicy` goes on the `<img>`; `imgAttrs` forwards `data-*`, `id`
 *   and other attributes to it; `imgStyles` adds classes to the `<img>`
 *   (`imageStyles` styles the figure).
 */
export interface PictureProps {
  imageStyles?: string
  imgStyles?: string
  smallImageUrl?: string
  imageUrl: string
  alt: string
  isBanner?: boolean
  width?: number
  height?: number
  aspectRatio?: string
  sizing?: 'fill' | 'intrinsic' | 'natural' | 'none'
  fit?: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
  placeholder?: string | false
  sizes?: string
  widths?: readonly number[]
  hideOnError?: boolean
  isTitleLogo?: boolean
  initials?: string
  optimize?: boolean
  referrerPolicy?: ReferrerPolicy
  imgAttrs?: PictureImgAttrs
}
