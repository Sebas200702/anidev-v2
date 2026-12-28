/**
 * The attribution of a stored picture. Every field is data written by the
 * scraper from Wikimedia Commons: text is cleaned and links are checked.
 *
 * @module domains/media/mappers/media-credit/mapper
 */
import type { CommonsCredit } from '@components/picture-credit/types'
import type { CreditFields, MediaCredit } from '@media/types/media-types'

/** Public domain dedications ask for no credit. */
const PUBLIC_DOMAIN = /^\s*(public domain|pd\b|cc0)/i
const LINK_HOSTS = new Set(['commons.wikimedia.org', 'creativecommons.org'])
const AUTHOR_LENGTH = 80
const LICENSE_LENGTH = 40

/** One line of plain text, cut to `max` characters. */
const toText = (value: string | null | undefined, max: number) => {
  const text = (value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ')
    .trim()
  if (!text) return null
  const characters = Array.from(text)
  if (characters.length <= max) return text
  return `${characters.slice(0, max - 1).join('')}…`
}

/** An `https` URL on Commons or Creative Commons, else `null`. */
const toLink = (value: string | null | undefined) => {
  const url = URL.parse(value ?? '')
  if (!url || !LINK_HOSTS.has(url.hostname)) return null
  if (url.protocol === 'http:') url.protocol = 'https:'
  return url.protocol === 'https:' ? url.href : null
}

/** @returns The credit a licence asks for, none for the public domain */
export const toMediaCredit = (
  fields: CreditFields
): MediaCredit | undefined => {
  const license = toText(fields.license, LICENSE_LENGTH)
  if (!license || PUBLIC_DOMAIN.test(license)) return undefined
  return {
    author: toText(fields.author, AUTHOR_LENGTH),
    license,
    licenseUrl: toLink(fields.licenseUrl),
    fileUrl: toLink(fields.filePageUrl),
  }
}

/**
 * The credit of a picture shown large: unlike {@link toMediaCredit}, a public
 * domain file still names Commons.
 *
 * @returns `null` without a licence or a file page
 */
export const toCommonsCredit = (fields: CreditFields): CommonsCredit | null => {
  const credit = toMediaCredit(fields)
  if (credit) return { source: 'commons', ...credit }
  const fileUrl = toLink(fields.filePageUrl)
  if (!fileUrl && !PUBLIC_DOMAIN.test(fields.license ?? '')) return null
  return {
    source: 'commons',
    author: null,
    license: null,
    licenseUrl: null,
    fileUrl,
  }
}
