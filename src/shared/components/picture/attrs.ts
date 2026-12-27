/**
 * Classes and extra attributes of a Picture's `<img>`.
 *
 * @module shared/components/picture/attrs
 */
import { toLightSurfaceUrl, toMediaSrcSet } from '@utils/media-variant'
import type { PictureImgAttrs, PictureProps } from './types'

export const normalize = (
  attrs: PictureImgAttrs = {}
): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue
    out[key] = value === true ? '' : value
  }
  return out
}

export const imageClass = (props: PictureProps) => {
  const { sizing = 'fill', fit = 'object-cover object-center' } = props
  const bySizing: Record<string, string> = {
    fill: `relative h-full w-full ${fit}`,
    natural: 'block h-full w-auto',
    none: '',
  }
  const base = bySizing[sizing] ?? 'block h-auto w-full'
  return [base, props.imgStyles].filter(Boolean).join(' ')
}

export const logoAttrs = (props: PictureProps): PictureImgAttrs => {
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
