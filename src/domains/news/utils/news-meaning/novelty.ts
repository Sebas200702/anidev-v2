/**
 * A trailer is called new only when a source headline calls it so: a video
 * weeks old reads as today's otherwise.
 *
 * @module domains/news/utils/news-meaning/novelty
 */
const CALLED =
  /\b(fresh|brand[- ]new|new (?:trailer|teaser|promo(?:tional)? video|video))\b/gi
const HEADLINE =
  /\b(new|first|second|third|\d+(st|nd|rd|th))\b.{0,30}\b(trailer|teaser|video|promo|pv)\b|\b(trailer|teaser|video)\b.{0,20}\b(unveils|previews|reveals|revealed)\b/i

export const staleNovelty = (
  text: string,
  headlines: { title: string }[]
): string[] =>
  headlines.some(({ title }) => HEADLINE.test(title))
    ? []
    : [...text.matchAll(CALLED)].map(([found]) => found)
