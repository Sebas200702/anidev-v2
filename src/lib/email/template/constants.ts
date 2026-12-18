/**
 * Look of the system emails: the stock dark theme of `styles/tokens.css`.
 *
 * @module lib/email/template/constants
 * @remarks
 * Mail clients support neither CSS variables nor SVG, so colours are fixed
 * and the pictures are PNG or JPEG at twice their size in `public/email/`.
 */
import { env } from '@config/env'
import { stripTrailingSlashes } from '@utils/string/trailing-slash-util'

export const COLORS = {
  surface: '#121212',
  raised: '#1c1c1c',
  border: '#4f4f4f',
  text: '#f6f6f6',
  muted: '#b0b0b0',
  accent: '#1858cf',
  accentText: '#a2c3fe',
} as const

export const FONT_HEADING = "'Kode Mono', Menlo, Consolas, monospace"
export const FONT_BODY =
  "'Nunito Sans', 'Segoe UI', Helvetica, Arial, sans-serif"

export const CARD_WIDTH = 560

/** Address of the site, with its final slash. */
export const SITE_URL = `${stripTrailingSlashes(env.APP_BASE_URL)}/`

/** Absolute URL of a picture in `public/email/`. */
export const getAssetUrl = (file: string): string => `${SITE_URL}email/${file}`
