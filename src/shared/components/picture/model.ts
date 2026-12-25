/**
 * View model of the shared Picture: the markup contract the Astro and React
 * renders both follow, so the `/media` URL and `srcset` rules live once.
 *
 * @module shared/components/picture/model
 */
import { isSafeAspectRatio } from '@utils/css-safe'
import {
  getMediaPlaceholderSlotTier,
  getMediaPlaceholderUrl,
  isMediaPlaceholderUrl,
} from '@utils/media-placeholder'
import { toLightSurfaceUrl, toMediaSrcSet } from '@utils/media-variant'
import type { PictureImgAttrs, PictureProps } from './types'

/** What a renderer needs to draw one Picture. */
export interface PictureView {
  figureClass: string
  figureStyle?: string
  imgClass: string
  src?: string
  srcset?: string
  sizes?: string
  width?: number
  height?: number
  loading: 'eager' | 'lazy'
  fetchPriority: 'high' | 'low' | 'auto'
  referrerPolicy?: ReferrerPolicy
  /** `srcset` of the light-scheme `<source>`, when the image has one. */
  lightSrcset?: string
  /** Extra `<img>` attributes (title-logo hooks plus the caller's). */
  attrs: Record<string, string>
  hideOnError: boolean
}

const normalize = (attrs: PictureImgAttrs = {}): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue
    out[key] = value === true ? '' : value
  }
  return out
}

const imageClass = (props: PictureProps) => {
  const { sizing = 'fill', fit = 'object-cover object-center' } = props
  const bySizing: Record<string, string> = {
    fill: `relative h-full w-full ${fit}`,
    natural: 'block h-full w-auto',
    none: '',
  }
  const base = bySizing[sizing] ?? 'block h-auto w-full'
  return [base, props.imgStyles].filter(Boolean).join(' ')
}

const logoAttrs = (props: PictureProps): PictureImgAttrs => {
  if (!props.isTitleLogo) return {}
  const dark = props.imageUrl
  const light = toLightSurfaceUrl(dark)
  return {
    'data-title-logo': '',
    'data-dark-src': dark,
    'data-light-src': light,
    ...(props.sizes !== undefined && {
      'data-dark-srcset': toMediaSrcSet(dark, props.widths),
      'data-light-srcset': toMediaSrcSet(light, props.widths),
    }),
  }
}

/** The hatch plate behind the image, or `undefined` when there is none. */
const plateUrl = (props: PictureProps, optimize: boolean, url: string) => {
  const { placeholder } = props
  if (typeof placeholder === 'string') {
    return isMediaPlaceholderUrl(placeholder) ? placeholder : undefined
  }
  if (placeholder === false || !optimize) return undefined
  return getMediaPlaceholderUrl(url, getMediaPlaceholderSlotTier(props.width))
}

/** `srcset` of the light-scheme `<source>`, when the image has one. */
const lightSrcsetOf = (
  props: PictureProps,
  url: string,
  lightMode: boolean
) => {
  if (!lightMode) return undefined
  const lightUrl = toLightSurfaceUrl(url)
  if (!lightUrl || lightUrl === url) return undefined
  return props.sizes ? toMediaSrcSet(lightUrl, props.widths) : lightUrl
}

const bannerDefaults = (props: PictureProps) => {
  const banner = Boolean(props.isBanner)
  return {
    width: props.width ?? (banner ? 1920 : undefined),
    height: props.height ?? (banner ? 1080 : undefined),
    loading: props.loading ?? (banner ? 'eager' : 'lazy'),
    fetchPriority: props.fetchPriority ?? (banner ? 'high' : 'low'),
  } as const
}

/** Resolves the props into the attributes every render shares. */
export const resolvePicture = (
  props: PictureProps,
  localsThemeMode?: string
): PictureView => {
  const { optimize = true, sizes, widths } = props
  // Only a title logo has theme variants.
  const themeMode = props.isTitleLogo ? localsThemeMode : undefined
  const themed = optimize && themeMode === 'light'
  const url = themed ? toLightSurfaceUrl(props.imageUrl) : props.imageUrl
  const plate = plateUrl(props, optimize, url)
  const style = [
    props.aspectRatio &&
      isSafeAspectRatio(props.aspectRatio) &&
      `aspect-ratio: ${props.aspectRatio}`,
    plate && `--plate: url('${plate}')`,
  ].filter(Boolean)
  const srcset = optimize && sizes ? toMediaSrcSet(url, widths) : undefined

  return {
    figureClass: [
      props.imageStyles,
      // `.relative` wins over `.absolute` in the CSS; absolute also contains.
      !props.imageStyles?.split(/\s+/).includes('absolute') && 'relative',
      'overflow-hidden',
      plate && 'media-plate',
    ]
      .filter(Boolean)
      .join(' '),
    figureStyle: style.length > 0 ? style.join('; ') : undefined,
    imgClass: imageClass(props),
    src: url || undefined,
    srcset,
    sizes: srcset ? sizes : undefined,
    ...bannerDefaults(props),
    referrerPolicy: props.referrerPolicy,
    lightSrcset: lightSrcsetOf(props, url, optimize && themeMode === 'system'),
    attrs: {
      ...(optimize ? normalize(logoAttrs(props)) : {}),
      ...normalize(props.imgAttrs),
    },
    hideOnError: props.hideOnError ?? false,
  }
}
