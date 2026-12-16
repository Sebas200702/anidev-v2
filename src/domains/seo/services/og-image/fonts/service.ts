/**
 * Fonts of the Open Graph cards.
 *
 * @module domains/seo/services/og-image/fonts
 * @remarks Static instances (wght 800/400, wght 700) cut from the OFL
 * variable fonts of google/fonts, because satori renders a variable font at
 * its default instance only. They are inlined at build time (`?inline`), so
 * the server bundle carries them and no `src/` path is read at runtime.
 * Decoded once per process.
 */
import type { Font } from 'satori'
import { OG_FONT_FAMILY } from '@seo/constants/og-image'
import nunitoRegular from '@/assets/og/fonts/NunitoSans-Regular.ttf?inline'
import nunitoExtraBold from '@/assets/og/fonts/NunitoSans-ExtraBold.ttf?inline'
import kodeBold from '@/assets/og/fonts/KodeMono-Bold.ttf?inline'

const decode = (dataUri: string): Buffer =>
  Buffer.from(dataUri.slice(dataUri.indexOf(',') + 1), 'base64')

let fonts: Font[] | undefined

/** Returns the satori font list, decoding the files on the first call. */
export const loadOgFonts = (): Font[] => {
  fonts ??= [
    {
      name: OG_FONT_FAMILY.body,
      data: decode(nunitoRegular),
      weight: 400,
      style: 'normal',
    },
    {
      name: OG_FONT_FAMILY.body,
      data: decode(nunitoExtraBold),
      weight: 800,
      style: 'normal',
    },
    {
      name: OG_FONT_FAMILY.label,
      data: decode(kodeBold),
      weight: 700,
      style: 'normal',
    },
  ]
  return fonts
}
