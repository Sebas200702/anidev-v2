/**
 * @module domains/news/utils/news-slug/util
 */
const MAX_LENGTH = 80

/** A word that does not fit is left out, unless it is the only one. */
const cutAtWord = (slug: string): string => {
  if (slug.length <= MAX_LENGTH) return slug
  const end = slug.lastIndexOf('-', MAX_LENGTH)
  return slug.slice(0, end > 0 ? end : MAX_LENGTH)
}

/** @returns ASCII words joined by dashes, as the table's check requires. */
export const newsSlug = (title: string): string =>
  cutAtWord(
    title
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  ) || 'news'
