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
  const base =
    sizing === 'fill'
      ? `relative h-full w-full ${fit}`
      : sizing === 'natural'
        ? 'block h-full w-auto'
        : sizing === 'none'
          ? ''
          : 'block h-auto w-full'
  return [base, props.imgStyles].filter(Boolean).join(' ')
}

const logoAttrs = (props: PictureProps): PictureImgAttrs => {
  if (!props.isTitleLogo) return {}
  const dark = props.imageUrl
  const light = toLightSurfaceUrl(dark)
  const responsive = props.sizes !== undefined
  return {
    'data-title-logo': '',
    'data-dark-src': dark,
    'data-light-src': light,
    ...(responsive && {
      'data-dark-srcset': toMediaSrcSet(dark, props.widths),
      'data-light-srcset': toMediaSrcSet(light, props.widths),
    }),
  }
}

/** Resolves the props into the attributes every render shares. */
export const resolvePicture = (
  props: PictureProps,
  localsThemeMode?: string
): PictureView => {
  const { optimize = true, isBanner, width, sizes, widths } = props
  // Only a title logo has theme variants (`localsThemeMode` is `locals.themeMode`).
  const themeMode = props.isTitleLogo ? localsThemeMode : undefined
  const themed = optimize && themeMode === 'light'
  const url = themed ? toLightSurfaceUrl(props.imageUrl) : props.imageUrl
  const { placeholder } = props
  const plate =
    typeof placeholder === 'string'
      ? isMediaPlaceholderUrl(placeholder)
        ? placeholder
        : undefined
      : placeholder === false || !optimize
        ? undefined
        : getMediaPlaceholderUrl(url, getMediaPlaceholderSlotTier(width))
  const style = [
    props.aspectRatio &&
      isSafeAspectRatio(props.aspectRatio) &&
      `aspect-ratio: ${props.aspectRatio}`,
    plate && `--plate: url('${plate}')`,
  ].filter(Boolean)
  const srcset = optimize && sizes ? toMediaSrcSet(url, widths) : undefined
  const lightUrl =
    optimize && themeMode === 'system' ? toLightSurfaceUrl(url) : undefined
  const lightSrcset =
    lightUrl && lightUrl !== url
      ? sizes
        ? toMediaSrcSet(lightUrl, widths)
        : lightUrl
      : undefined

  return {
    figureClass: [
      props.imageStyles,
      'relative overflow-hidden',
      plate && 'media-plate',
    ]
      .filter(Boolean)
      .join(' '),
    figureStyle: style.length > 0 ? style.join('; ') : undefined,
    imgClass: imageClass(props),
    src: url || undefined,
    srcset,
    sizes: srcset ? sizes : undefined,
    width: width ?? (isBanner ? 1920 : undefined),
    height: props.height ?? (isBanner ? 1080 : undefined),
    loading: props.loading ?? (isBanner ? 'eager' : 'lazy'),
    fetchPriority: props.fetchPriority ?? (isBanner ? 'high' : 'low'),
    referrerPolicy: props.referrerPolicy,
    lightSrcset,
    attrs: {
      ...(optimize ? normalize(logoAttrs(props)) : {}),
      ...normalize(props.imgAttrs),
    },
    hideOnError: props.hideOnError ?? false,
  }
}
