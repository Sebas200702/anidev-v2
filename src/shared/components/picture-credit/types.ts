/**
 * Where a shown picture comes from, as its licence asks a page to say.
 *
 * @module shared/components/picture-credit/types
 */

/** A portrait taken from a profile on X. */
export interface XCredit {
  source: 'x'
  href: string
}

/**
 * A file from Wikimedia Commons. `license` is `null` when it asks for no
 * credit (public domain, CC0); links are already checked.
 */
export interface CommonsCredit {
  source: 'commons'
  author: string | null
  license: string | null
  licenseUrl: string | null
  /** Page that describes the file. */
  fileUrl: string | null
}

export type PictureCredit = XCredit | CommonsCredit
